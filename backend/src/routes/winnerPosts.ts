import { Router } from 'express';
import { and, count, desc, eq, or } from 'drizzle-orm';
import { db } from '../db';
import { winnerPosts } from '../db/schema';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { winnerPostExcerpt } from '../utils/winnerPosts';
import { slugify } from '../utils/slug';

const router = Router();

const clampLimit = (value: unknown): number =>
    Math.min(Math.max(parseInt(String(value || '12'), 10) || 12, 1), 100);

const clampOffset = (value: unknown): number =>
    Math.max(parseInt(String(value || '0'), 10) || 0, 0);

const publishedWhere = eq(winnerPosts.published, true);

// Public list: only published winner announcements, newest first.
router.get('/', asyncHandler(async (req, res) => {
    const limit = clampLimit(req.query.limit);
    const offset = clampOffset(req.query.offset);

    const rows = await db.select({
        id: winnerPosts.id,
        slug: winnerPosts.slug,
        title: winnerPosts.title,
        body: winnerPosts.body,
        giveawayUrl: winnerPosts.giveawayUrl,
        announcementUrl: winnerPosts.announcementUrl,
        createdAt: winnerPosts.createdAt,
        updatedAt: winnerPosts.updatedAt,
    })
        .from(winnerPosts)
        .where(publishedWhere)
        .orderBy(desc(winnerPosts.createdAt), desc(winnerPosts.id))
        .limit(limit)
        .offset(offset);

    const [total] = await db.select({ count: count() })
        .from(winnerPosts)
        .where(publishedWhere);

    res.json({
        data: rows.map(({ body, ...post }) => ({
            ...post,
            excerpt: winnerPostExcerpt(body),
        })),
        totalCount: total?.count ?? 0,
    });
}));

// Public detail: accept the canonical slug, a normalized slug, or a legacy id.
router.get('/:slug', asyncHandler(async (req, res) => {
    const { slug } = req.params as { slug: string };
    const normalized = slugify(slug, '');
    const matches = [eq(winnerPosts.slug, slug), eq(winnerPosts.id, slug)];
    if (normalized) matches.push(eq(winnerPosts.slug, normalized));

    const [post] = await db.select().from(winnerPosts)
        .where(and(publishedWhere, or(...matches)))
        .limit(1);

    if (!post) throw new ApiError(404, 'Objava dobitnika nije pronađena');

    res.json({ ...post, excerpt: winnerPostExcerpt(post.body, 240) });
}));

export default router;
