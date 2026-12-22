import { or, sql } from 'drizzle-orm';
import { db } from '../db';
import { blogPosts } from '../db/schema';
import { slugify } from './slug';

/** Build a URL-safe, unique slug for a blog post title. */
export const makeUniqueBlogPostSlug = async (title: string): Promise<string> => {
    const base = slugify(title, 'clanak');
    const existing = await db
        .select({ slug: blogPosts.slug })
        .from(blogPosts)
        .where(or(
            sql`${blogPosts.slug} = ${base}`,
            sql`${blogPosts.slug} LIKE ${`${base}-%`}`,
        ));

    const taken = new Set(existing.map(row => row.slug).filter(Boolean));
    if (!taken.has(base)) return base;

    let suffix = 2;
    while (taken.has(`${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
};

const ENTITIES: Record<string, string> = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
};

/** Derive a short plain-text summary from the rich-text body. */
export const blogPostExcerpt = (html: string, maxLength = 180): string => {
    const text = String(html || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&(?:nbsp|#160);/gi, ' ')
        .replace(/&[a-z]+;|&#\d+;/gi, (entity) => ENTITIES[entity.toLowerCase()] || ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}…`;
};
