import { eq, inArray, or, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import { brands } from '../db/schema';
import { slugify } from './slug';

export interface BrandInput {
    id?: string;
    name?: string;
    logoUrl?: string;
}

const cleanName = (value?: string | null) => (value || '').trim();

export const makeUniqueBrandSlug = async (name: string, excludeId?: string): Promise<string> => {
    const base = slugify(name) || `brend-${uuidv4().slice(0, 8)}`;
    let candidate = base;
    let suffix = 2;

    while (true) {
        const [existing] = await db
            .select({ id: brands.id })
            .from(brands)
            .where(eq(brands.slug, candidate));

        if (!existing || existing.id === excludeId) return candidate;
        candidate = `${base}-${suffix++}`;
    }
};

/** Find an existing brand by id or name (case-insensitive), or create it. */
export const resolveOrCreateBrand = async (input: BrandInput): Promise<{ id: string; name: string; slug: string; logoUrl: string | null } | null> => {
    const name = cleanName(input.name);
    const id = cleanName(input.id);

    if (id) {
        const [existing] = await db.select().from(brands).where(eq(brands.id, id));
        if (existing) {
            // Optionally refresh logo/name if admin provided better data.
            const nextName = name || existing.name;
            const nextLogo = cleanName(input.logoUrl) || existing.logoUrl;
            if (nextName !== existing.name || nextLogo !== existing.logoUrl) {
                const [updated] = await db.update(brands)
                    .set({ name: nextName, logoUrl: nextLogo, updatedAt: new Date() })
                    .where(eq(brands.id, existing.id))
                    .returning();
                return { id: updated.id, name: updated.name, slug: updated.slug, logoUrl: updated.logoUrl ?? null };
            }
            return { id: existing.id, name: existing.name, slug: existing.slug, logoUrl: existing.logoUrl ?? null };
        }
    }

    if (!name) return null;

    const [byName] = await db.select().from(brands)
        .where(sql`lower(${brands.name}) = lower(${name})`);
    if (byName) {
        const nextLogo = cleanName(input.logoUrl) || byName.logoUrl;
        if (nextLogo !== byName.logoUrl) {
            const [updated] = await db.update(brands)
                .set({ logoUrl: nextLogo, updatedAt: new Date() })
                .where(eq(brands.id, byName.id))
                .returning();
            return { id: updated.id, name: updated.name, slug: updated.slug, logoUrl: updated.logoUrl ?? null };
        }
        return { id: byName.id, name: byName.name, slug: byName.slug, logoUrl: byName.logoUrl ?? null };
    }

    const slug = await makeUniqueBrandSlug(name);
    const [created] = await db.insert(brands).values({
        id: uuidv4(),
        slug,
        name,
        logoUrl: cleanName(input.logoUrl) || null,
        createdAt: new Date(),
        updatedAt: new Date(),
    }).returning();

    return { id: created.id, name: created.name, slug: created.slug, logoUrl: created.logoUrl ?? null };
};

/** Attach canonical brand hub slugs (never UUIDs) for public brand links. */
export const attachBrandSlugs = async <T extends { brandId?: string | null; brand?: string | null }>(
    rows: T[],
): Promise<Array<T & { brandSlug: string | null }>> => {
    if (!rows.length) return [];

    const ids = [...new Set(rows.map(r => cleanName(r.brandId)).filter(Boolean))];
    const names = [...new Set(rows.map(r => cleanName(r.brand).toLowerCase()).filter(Boolean))];

    if (!ids.length && !names.length) {
        return rows.map(r => ({ ...r, brandSlug: null }));
    }

    const conditions = [];
    if (ids.length) conditions.push(inArray(brands.id, ids));
    if (names.length) conditions.push(inArray(sql`lower(${brands.name})`, names));

    const brandRows = await db
        .select({ id: brands.id, slug: brands.slug, name: brands.name })
        .from(brands)
        .where(or(...conditions));

    const byId = new Map(brandRows.map(b => [b.id, b.slug]));
    const byName = new Map(brandRows.map(b => [b.name.trim().toLowerCase(), b.slug]));

    return rows.map((row) => {
        const slug = (row.brandId ? byId.get(row.brandId) : undefined)
            || (row.brand ? byName.get(row.brand.trim().toLowerCase()) : undefined)
            || null;
        return { ...row, brandSlug: slug };
    });
};
