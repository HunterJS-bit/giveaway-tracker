import { eq, sql } from 'drizzle-orm';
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
