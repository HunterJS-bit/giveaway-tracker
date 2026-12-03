import { db } from '../db';
import { giveaways } from '../db/schema';
import { eq, or, sql } from 'drizzle-orm';
import { slugify } from './slug';

/** Build a slug that does not collide with an existing giveaway. */
export const makeUniqueSlug = async (title: string): Promise<string> => {
    const base = slugify(title);
    const existing = await db
        .select({ slug: giveaways.slug })
        .from(giveaways)
        .where(or(eq(giveaways.slug, base), sql`${giveaways.slug} LIKE ${`${base}-%`}`));

    const taken = new Set(existing.map(row => row.slug).filter(Boolean) as string[]);
    if (!taken.has(base)) return base;

    let suffix = 2;
    while (taken.has(`${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
};

/** Accept either an array or a comma-separated admin form value. */
export const normalizeRetailers = (value: unknown): string[] => {
    const values = Array.isArray(value)
        ? value
        : typeof value === 'string'
            ? value.split(',')
            : [];

    return [...new Set(
        values
            .map(item => slugify(String(item), ''))
            .filter(Boolean),
    )];
};
