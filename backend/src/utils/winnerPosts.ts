import { or, sql } from 'drizzle-orm';
import { db } from '../db';
import { winnerPosts } from '../db/schema';
import { slugify } from './slug';
import { blogPostExcerpt as htmlExcerpt } from './blogPosts';

export const winnerPostExcerpt = (html: string, maxLength = 180): string =>
    htmlExcerpt(html, maxLength);

/** Build a URL-safe, unique slug from a winner announcement title. */
export const makeUniqueWinnerPostSlug = async (title: string): Promise<string> => {
    const base = slugify(title, 'dobitnik');
    const existing = await db
        .select({ slug: winnerPosts.slug })
        .from(winnerPosts)
        .where(or(
            sql`${winnerPosts.slug} = ${base}`,
            sql`${winnerPosts.slug} LIKE ${`${base}-%`}`,
        ));

    const taken = new Set(existing.map(row => row.slug).filter(Boolean));
    if (!taken.has(base)) return base;

    let suffix = 2;
    while (taken.has(`${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
};
