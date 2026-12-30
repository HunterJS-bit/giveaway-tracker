import { Router } from 'express';
import { and, desc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { db } from '../db';
import { giveaways, giveawayRewards, rewards } from '../db/schema';
import { asyncHandler, ApiError } from '../middleware/errorHandler';

const router = Router();

// List rewards that are actually used by active giveaways (for chips/autocomplete).
router.get('/', asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '100'), 10) || 100, 1), 200);
    const search = String(req.query.search || '').trim();
    const now = new Date();

    const where = [eq(giveaways.status, 'active'), or(isNull(giveaways.endDate), gt(giveaways.endDate, now))];
    if (search) {
        where.push(sql`${rewards.name} ILIKE ${`%${search}%`}`);
    }

    const rows = await db
        .select({
            id: rewards.id,
            slug: rewards.slug,
            name: rewards.name,
            giveawayCount: sql<number>`count(distinct ${giveawayRewards.giveawayId})::int`,
        })
        .from(rewards)
        .innerJoin(giveawayRewards, eq(giveawayRewards.rewardId, rewards.id))
        .innerJoin(giveaways, eq(giveawayRewards.giveawayId, giveaways.id))
        .where(and(...where))
        .groupBy(rewards.id, rewards.slug, rewards.name)
        .orderBy(desc(sql`count(distinct ${giveawayRewards.giveawayId})`), rewards.name)
        .limit(limit);

    res.json({ data: rows });
}));

// Single reward by slug (for /nagrade/{slug} hub SEO).
router.get('/:slug', asyncHandler(async (req, res) => {
    const { slug } = req.params as { slug: string };
    const [reward] = await db.select().from(rewards).where(eq(rewards.slug, slug)).limit(1);
    if (!reward) throw new ApiError(404, 'Nagrada nije pronađena');

    const now = new Date();
    const [activeCount] = await db
        .select({ count: sql<number>`count(distinct ${giveaways.id})::int` })
        .from(giveawayRewards)
        .innerJoin(giveaways, eq(giveawayRewards.giveawayId, giveaways.id))
        .where(and(
            eq(giveawayRewards.rewardId, reward.id),
            eq(giveaways.status, 'active'),
            or(isNull(giveaways.endDate), gt(giveaways.endDate, now)),
        ));

    res.json({ ...reward, activeGiveawayCount: activeCount?.count ?? 0 });
}));

export default router;
