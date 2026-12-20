import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../db';
import { categories, giveaways } from '../db/schema';
import { canonicalCategorySlug } from './categories';
import { normalizeCountry } from './countries';
import { resolveOrCreateBrand } from './brands';
import loggerInstance from './logger';
import { inferPlatform, slugify } from './slug';

/**
 * Backfill SEO and brand fields for databases created before the slug/brand
 * migrations.
 *
 * Production applies schema changes with `drizzle-kit push`, which only adds
 * the new columns — it never runs the hand-written SQL backfills. This function
 * runs once at startup and is idempotent: it only rewrites giveaways that still
 * have no slug, so fields edited later in the admin UI are never overwritten.
 */

const RETAILER_PATTERNS: Array<[string, RegExp]> = [
    ['lidl', /(^|[^a-z])lidl([^a-z]|$)/],
    ['maxi', /(^|[^a-z])maxi([^a-z]|$)/],
    ['idea', /(^|[^a-z])idea([^a-z]|$)/],
    ['roda', /(^|[^a-z])roda([^a-z]|$)/],
    ['dm', /(^|[^a-z])dm([^a-z]|$)/],
    ['lilly', /(^|[^a-z])lilly([^a-z]|$)/],
];

const RECEIPT_PATTERN = /(fiskaln|račun|racun|potvrda o kupovini|dokaz o kupovini)/;
const PAID_ENTRY_PATTERN = /(kupovin|kupovina|uz račun|uz racun)/;

const uniqueSlug = (base: string, taken: Set<string>): string => {
    if (!taken.has(base)) {
        taken.add(base);
        return base;
    }

    let suffix = 2;
    while (taken.has(`${base}-${suffix}`)) suffix += 1;

    const slug = `${base}-${suffix}`;
    taken.add(slug);
    return slug;
};

/**
 * Rewrite legacy/mixed-case category slugs to their canonical Serbian form.
 * If a database already contains both `Tech` and `tehnologija`, the row that
 * already has the canonical slug keeps it and the duplicate gets a suffix.
 */
const backfillCategorySlugs = async (): Promise<void> => {
    const rows = await db
        .select()
        .from(categories)
        .orderBy(asc(categories.createdAt), asc(categories.id));

    if (rows.length === 0) return;

    const groups = new Map<string, typeof rows>();
    for (const row of rows) {
        const canonical = canonicalCategorySlug(row.slug) || row.slug;
        const group = groups.get(canonical) ?? [];
        group.push(row);
        groups.set(canonical, group);
    }

    const currentSlugs = new Map(rows.map(row => [row.id, row.slug]));
    const reserved = new Set<string>();
    const plans: Array<{ id: string; target: string }> = [];

    for (const [canonical, group] of groups) {
        group.sort((a, b) => {
            const aExact = a.slug === canonical ? 0 : 1;
            const bExact = b.slug === canonical ? 0 : 1;
            return aExact - bExact
                || a.createdAt.getTime() - b.createdAt.getTime()
                || a.id.localeCompare(b.id);
        });

        let suffix = 1;
        for (const row of group) {
            let target = suffix === 1 ? canonical : `${canonical}-${suffix}`;
            while (reserved.has(target)) {
                suffix += 1;
                target = `${canonical}-${suffix}`;
            }
            reserved.add(target);
            plans.push({ id: row.id, target });
            suffix += 1;
        }
    }

    const changes = plans.filter(plan => currentSlugs.get(plan.id) !== plan.target);
    if (changes.length === 0) return;

    // Move through temporary unique slugs first so swapping/colliding legacy
    // slugs cannot trip the unique index mid-transaction.
    await db.transaction(async (tx) => {
        for (const change of changes) {
            await tx.update(categories)
                .set({ slug: `__seo_tmp__${change.id}` })
                .where(eq(categories.id, change.id));
        }
        for (const change of changes) {
            await tx.update(categories)
                .set({ slug: change.target })
                .where(eq(categories.id, change.id));
        }
    });

    loggerInstance.info({ updated: changes.length }, 'Backfilled category slugs');
};

/** Point giveaways at canonical category slugs so filters keep working. */
const backfillGiveawayCategories = async (): Promise<void> => {
    const rows = await db
        .select({ id: giveaways.id, category: giveaways.category })
        .from(giveaways);

    for (const row of rows) {
        const target = canonicalCategorySlug(row.category);
        if (target && target !== row.category) {
            await db.update(giveaways)
                .set({ category: target })
                .where(eq(giveaways.id, row.id));
        }
    }
};

/** Generate slugs and infer platform/receipt/retailer metadata for old rows. */
const backfillGiveaways = async (): Promise<void> => {
    const rows = await db
        .select({
            id: giveaways.id,
            slug: giveaways.slug,
            title: giveaways.title,
            brand: giveaways.brand,
            description: giveaways.description,
            prize: giveaways.prize,
            entryUrl: giveaways.entryUrl,
            createdAt: giveaways.createdAt,
        })
        .from(giveaways)
        .orderBy(asc(giveaways.createdAt), asc(giveaways.id));

    const taken = new Set<string>();
    for (const row of rows) {
        if (row.slug) taken.add(row.slug);
    }

    let updated = 0;

    for (const row of rows) {
        // A slug is assigned on create, so a missing slug means this row
        // predates the SEO migration and still needs its fields filled in.
        if (row.slug) continue;

        const slug = uniqueSlug(slugify(row.title || row.prize || ''), taken);
        const paymentText = [row.title, row.description, row.prize]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        const requiresReceipt = RECEIPT_PATTERN.test(paymentText);
        const isFree = !requiresReceipt && !PAID_ENTRY_PATTERN.test(paymentText);
        const retailerText = [row.title, row.brand, row.description]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        const retailers = RETAILER_PATTERNS
            .filter(([, pattern]) => pattern.test(retailerText))
            .map(([retailer]) => retailer);

        await db.update(giveaways)
            .set({
                slug,
                platform: inferPlatform(row.entryUrl),
                requiresReceipt,
                isFree,
                retailers,
            })
            .where(eq(giveaways.id, row.id));

        updated += 1;
    }

    if (updated > 0) {
        loggerInstance.info({ updated }, 'Backfilled giveaway SEO fields');
    }
};

/** Rewrite legacy country names/slugs to the ISO-style codes used by hubs. */
const backfillCountries = async (): Promise<void> => {
    const rows = await db
        .select({ id: giveaways.id, country: giveaways.country })
        .from(giveaways);

    let updated = 0;

    for (const row of rows) {
        const code = normalizeCountry(row.country);
        if (code && code !== row.country) {
            await db.update(giveaways)
                .set({ country: code })
                .where(eq(giveaways.id, row.id));
            updated += 1;
        }
    }

    if (updated > 0) {
        loggerInstance.info({ updated }, 'Backfilled giveaway country codes');
    }
};

/**
 * Older giveaways stored the brand as a plain text label. Create a real brand
 * row for each label and link the giveaways, so /brendovi is populated without
 * requiring admins to re-enter existing campaigns.
 */
const backfillBrands = async (): Promise<void> => {
    const rows = await db
        .selectDistinct({
            brand: giveaways.brand,
            logoUrl: giveaways.brandLogoUrl,
        })
        .from(giveaways)
        .where(and(
            sql`${giveaways.brand} is not null`,
            sql`trim(${giveaways.brand}) <> ''`,
        ));

    let linked = 0;

    for (const row of rows) {
        const name = (row.brand || '').trim();
        if (!name) continue;

        try {
            const brand = await resolveOrCreateBrand({
                name,
                logoUrl: row.logoUrl || undefined,
            });
            if (!brand) continue;

            const updated = await db.update(giveaways)
                .set({
                    brandId: brand.id,
                    brand: brand.name,
                    brandLogoUrl: brand.logoUrl || row.logoUrl || null,
                })
                .where(and(
                    isNull(giveaways.brandId),
                    sql`lower(${giveaways.brand}) = lower(${name})`,
                ))
                .returning({ id: giveaways.id });

            linked += updated.length;
        } catch (err) {
            // A single bad legacy label must not prevent the server from
            // starting or the rest of the brands from being backfilled.
            loggerInstance.warn({ err, brand: name }, 'Brand backfill failed for label');
        }
    }

    if (linked > 0) {
        loggerInstance.info({ linked }, 'Linked giveaways to brands');
    }
};

export const runSeoBackfill = async (): Promise<void> => {
    await backfillCategorySlugs();
    await backfillGiveawayCategories();
    await backfillGiveaways();
    await backfillCountries();
    await backfillBrands();
};
