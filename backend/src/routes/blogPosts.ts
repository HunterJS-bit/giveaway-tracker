import { Router } from 'express';
import { and, count, desc, eq, or } from 'drizzle-orm';
import { db } from '../db';
import { blogPosts } from '../db/schema';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { blogPostExcerpt } from '../utils/blogPosts';
import { slugify } from '../utils/slug';

const router = Router();

const clampLimit = (value: unknown): number =>
    Math.min(Math.max(parseInt(String(value || '12'), 10) || 12, 1), 100);

const clampOffset = (value: unknown): number =>
    Math.max(parseInt(String(value || '0'), 10) || 0, 0);

const publishedWhere = eq(blogPosts.published, true);

// Public list: only published posts, newest first.
router.get('/', asyncHandler(async (req, res) => {
    const limit = clampLimit(req.query.limit);
    const offset = clampOffset(req.query.offset);

    const rows = await db.select({
        id: blogPosts.id,
        slug: blogPosts.slug,
        title: blogPosts.title,
        body: blogPosts.body,
        createdAt: blogPosts.createdAt,
        updatedAt: blogPosts.updatedAt,
    })
        .from(blogPosts)
        .where(publishedWhere)
        .orderBy(desc(blogPosts.createdAt), desc(blogPosts.id))
        .limit(limit)
        .offset(offset);

    const [total] = await db.select({ count: count() })
        .from(blogPosts)
        .where(publishedWhere);

    res.json({
        data: rows.map(({ body, ...post }) => ({
            ...post,
            excerpt: blogPostExcerpt(body),
        })),
        totalCount: total?.count ?? 0,
    });
}));

// Public detail: accept the canonical slug, a legacy id, or a normalized slug.
router.get('/:slug', asyncHandler(async (req, res) => {
    const { slug } = req.params as { slug: string };
    const normalized = slugify(slug, '');
    const matches = [eq(blogPosts.slug, slug), eq(blogPosts.id, slug)];
    if (normalized) matches.push(eq(blogPosts.slug, normalized));

    const [post] = await db.select().from(blogPosts)
        .where(and(publishedWhere, or(...matches)))
        .limit(1);

    if (!post) throw new ApiError(404, 'Objava nije pronađena');

    res.json({ ...post, excerpt: blogPostExcerpt(post.body, 240) });
}));

export default router;
