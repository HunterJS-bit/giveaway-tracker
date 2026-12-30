import { Router } from 'express';
import { db } from '../db';
import { giveaways, comments, rewards, giveawayRewards } from '../db/schema';
import { eq, desc, asc, ne, and, or, sql, count, lt, gt, isNull, isNotNull, inArray } from 'drizzle-orm';
import { attachBrandSlugs } from '../utils/brands';
import { v4 as uuidv4 } from 'uuid';
import { requireAdmin, AuthRequest } from '../middleware/auth';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { inferPlatform } from '../utils/slug';
import { makeUniqueSlug, normalizeRetailers } from '../utils/giveaway';
import { normalizeCountry } from '../utils/countries';
import { getRewardsForGiveawayIds } from '../utils/rewards';

const router = Router();

// Country hubs send ISO-style codes, but older integrations may send a name
// such as "Hrvatska". Normalize both to the stored code and reject only values
// we cannot map, instead of silently returning every country.
const readCountry = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    if (!value.trim()) return null;

    const code = normalizeCountry(value);
    if (!code) {
        throw new ApiError(400, 'Invalid country');
    }
    return code;
};

// Stricter limiter for comments (anti-spam)
const postLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: { error: 'Post limit reached. Please try again after an hour.' }
});

const CommentSchema = z.object({
    userName: z.string().min(2).max(50),
    content: z.string().min(1).max(1000),
});

// Get all giveaways with optional pagination and filters
router.get('/', asyncHandler(async (req, res) => {
    const limitStr = req.query.limit as string;
    const offsetStr = req.query.offset as string;
    const sort = req.query.sort as string;
    const categoryFilter = req.query.category as string;
    const platformFilter = req.query.platform as string;
    const search = req.query.search as string;
    const receiptsFilter = req.query.receipts as string;
    const freeFilter = req.query.free as string;
    const retailerFilter = req.query.retailer as string;
    const rewardFilter = req.query.reward as string;
    const brandFilter = req.query.brand as string;
    const brandIdFilter = req.query.brandId as string;
    const countryFilter = readCountry(req.query.country);

    let orderClause = [desc(giveaways.isFeatured), desc(giveaways.createdAt)];

    if (sort === 'endingSoon') {
        orderClause = [desc(giveaways.isFeatured), asc(giveaways.endDate)];
    } else if (sort === 'highestValue') {
        orderClause = [desc(giveaways.isFeatured), desc(giveaways.prizeValue)];
    }

    let whereConditions = [];
    if (categoryFilter && categoryFilter !== 'All') {
        whereConditions.push(eq(giveaways.category, categoryFilter));
    }
    if (search) {
        whereConditions.push(sql`(${giveaways.title} ILIKE ${`%${search}%`} OR ${giveaways.brand} ILIKE ${`%${search}%`} OR exists (
            select 1 from giveaway_rewards gr
            inner join rewards r on r.id = gr.reward_id
            where gr.giveaway_id = ${giveaways.id} and r.name ILIKE ${`%${search}%`}
        ))`);
    }
    if (platformFilter && platformFilter !== 'All') {
        whereConditions.push(eq(giveaways.platform, platformFilter));
    }
    if (receiptsFilter === '1' || receiptsFilter === 'true') {
        whereConditions.push(eq(giveaways.requiresReceipt, true));
    }
    if (freeFilter === '1' || freeFilter === 'true') {
        whereConditions.push(eq(giveaways.isFree, true));
    }
    if (retailerFilter) {
        whereConditions.push(sql`${giveaways.retailers} @> ARRAY[${retailerFilter}]::text[]`);
    }
    if (rewardFilter) {
        whereConditions.push(sql`exists (
            select 1 from giveaway_rewards gr
            inner join rewards r on r.id = gr.reward_id
            where gr.giveaway_id = ${giveaways.id} and r.slug = ${rewardFilter}
        )`);
    }
    if (brandIdFilter) {
        whereConditions.push(eq(giveaways.brandId, brandIdFilter));
    } else if (brandFilter) {
        whereConditions.push(sql`lower(${giveaways.brand}) = lower(${brandFilter})`);
    }
    if (countryFilter) {
        whereConditions.push(eq(giveaways.country, countryFilter));
    }
    whereConditions.push(eq(giveaways.status, 'active'));

    // Only future (or undated) giveaways belong in the active feed; anything
    // past its end date is shown on the expired page instead.
    const now = new Date();
    whereConditions.push(or(isNull(giveaways.endDate), gt(giveaways.endDate, now)));

    const combinedWhere = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    const [countResult] = await db.select({ count: count() }).from(giveaways).where(combinedWhere);
    const totalCount = countResult?.count ?? 0;

    let query = db.select().from(giveaways)
        .where(combinedWhere)
        .$dynamic()
        .orderBy(...orderClause as any);

    if (limitStr) {
        const limit = parseInt(limitStr, 10);
        if (!isNaN(limit)) query = query.limit(limit);
    }
    if (offsetStr) {
        const offset = parseInt(offsetStr, 10);
        if (!isNaN(offset)) query = query.offset(offset);
    }

    const allGiveaways = await query;
    const rewardMap = await getRewardsForGiveawayIds(allGiveaways.map((g: any) => g.id));
    const withRewards = allGiveaways.map((g: any) => ({ ...g, rewards: rewardMap.get(g.id) || [] }));
    const data = await attachBrandSlugs(withRewards);
    res.json({ data, totalCount });
}));

// Get expired giveaways: status is "expired" or the end date has already passed.
// This route must be declared before "/:id" so "expired" is not treated as an ID.
// It accepts the same filters as the active feed so small topic hubs can show
// past campaigns without mixing them into their active ItemList.
router.get('/expired', asyncHandler(async (req, res) => {
    const limitStr = req.query.limit as string;
    const offsetStr = req.query.offset as string;
    const categoryFilter = req.query.category as string;
    const platformFilter = req.query.platform as string;
    const receiptsFilter = req.query.receipts as string;
    const freeFilter = req.query.free as string;
    const retailerFilter = req.query.retailer as string;
    const rewardFilter = req.query.reward as string;
    const brandFilter = req.query.brand as string;
    const brandIdFilter = req.query.brandId as string;
    const countryFilter = readCountry(req.query.country);

    const now = new Date();
    const expiredWhere = or(
        eq(giveaways.status, 'expired'),
        lt(giveaways.endDate, now)
    );
    const filters = [expiredWhere];
    if (categoryFilter && categoryFilter !== 'All') {
        filters.push(eq(giveaways.category, categoryFilter));
    }
    if (platformFilter && platformFilter !== 'All') {
        filters.push(eq(giveaways.platform, platformFilter));
    }
    if (receiptsFilter === '1' || receiptsFilter === 'true') {
        filters.push(eq(giveaways.requiresReceipt, true));
    }
    if (freeFilter === '1' || freeFilter === 'true') {
        filters.push(eq(giveaways.isFree, true));
    }
    if (retailerFilter) {
        filters.push(sql`${giveaways.retailers} @> ARRAY[${retailerFilter}]::text[]`);
    }
    if (rewardFilter) {
        filters.push(sql`exists (
            select 1 from giveaway_rewards gr
            inner join rewards r on r.id = gr.reward_id
            where gr.giveaway_id = ${giveaways.id} and r.slug = ${rewardFilter}
        )`);
    }
    if (brandIdFilter) {
        filters.push(eq(giveaways.brandId, brandIdFilter));
    } else if (brandFilter) {
        filters.push(sql`lower(${giveaways.brand}) = lower(${brandFilter})`);
    }
    if (countryFilter) {
        filters.push(eq(giveaways.country, countryFilter));
    }
    const combinedWhere = and(...filters);

    const [countResult] = await db.select({ count: count() }).from(giveaways).where(combinedWhere);
    const totalCount = countResult?.count ?? 0;

    let query = db.select().from(giveaways)
        .where(combinedWhere)
        .$dynamic()
        .orderBy(desc(giveaways.endDate));

    if (limitStr) {
        const limit = parseInt(limitStr, 10);
        if (!isNaN(limit)) query = query.limit(limit);
    }
    if (offsetStr) {
        const offset = parseInt(offsetStr, 10);
        if (!isNaN(offset)) query = query.offset(offset);
    }

    const expiredGiveaways = await query;
    const rewardMap = await getRewardsForGiveawayIds(expiredGiveaways.map((g: any) => g.id));
    const withRewards = expiredGiveaways.map((g: any) => ({ ...g, rewards: rewardMap.get(g.id) || [] }));
    const data = await attachBrandSlugs(withRewards);
    res.json({ data, totalCount });
}));

// Get giveaways with an announced winner (for /dobitnici).
// Declared before "/:id" so "winners" is not treated as an ID.
router.get('/winners', asyncHandler(async (req, res) => {
    const limitStr = req.query.limit as string;
    const offsetStr = req.query.offset as string;

    const combinedWhere = and(
        isNotNull(giveaways.winnerName),
        ne(giveaways.winnerName, ''),
        sql`btrim(${giveaways.winnerName}) <> ''`,
    );

    const [countResult] = await db.select({ count: count() }).from(giveaways).where(combinedWhere);
    const totalCount = countResult?.count ?? 0;

    let query = db.select().from(giveaways)
        .where(combinedWhere)
        .$dynamic()
        .orderBy(sql`${giveaways.winnerAnnouncedAt} DESC NULLS LAST`, desc(giveaways.endDate));

    if (limitStr) {
        const limit = parseInt(limitStr, 10);
        if (!isNaN(limit)) query = query.limit(limit);
    }
    if (offsetStr) {
        const offset = parseInt(offsetStr, 10);
        if (!isNaN(offset)) query = query.offset(offset);
    }

    const winners = await query;
    const rewardMap = await getRewardsForGiveawayIds(winners.map((g: any) => g.id));
    const withRewards = winners.map((g: any) => ({ ...g, rewards: rewardMap.get(g.id) || [] }));
    const data = await attachBrandSlugs(withRewards);
    res.json({ data, totalCount });
}));

// Get a single giveaway by ID or slug. The slug is canonical; UUID lookup is
// kept so old /giveaways/{uuid} URLs can be resolved before a 301 redirect.
router.get('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [giveaway] = await db.select().from(giveaways)
        .where(or(eq(giveaways.id, id), eq(giveaways.slug, id)));

    if (!giveaway) {
        throw new ApiError(404, 'Giveaway not found');
    }
    const rewardMap = await getRewardsForGiveawayIds([giveaway.id]);
    const [withBrand] = await attachBrandSlugs([{ ...giveaway, rewards: rewardMap.get(giveaway.id) || [] }]);
    res.json(withBrand);
}));

// Get similar giveaways related to exactly one giveaway by category
router.get('/:id/similar', asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [giveaway] = await db.select({ id: giveaways.id, category: giveaways.category })
        .from(giveaways)
        .where(or(eq(giveaways.id, id), eq(giveaways.slug, id)));

    if (!giveaway) {
        throw new ApiError(404, 'Giveaway not found');
    }

    const similarGiveaways = await db.select()
        .from(giveaways)
        .where(and(
            eq(giveaways.category, giveaway.category),
            ne(giveaways.id, giveaway.id),
            eq(giveaways.status, 'active'),
            or(isNull(giveaways.endDate), gt(giveaways.endDate, new Date()))
        ))
        .orderBy(desc(giveaways.createdAt))
        .limit(3);

    res.json(await attachBrandSlugs(similarGiveaways));
}));

// Create a new giveaway (Admin or Internal)
router.post('/', requireAdmin as any, asyncHandler(async (req, res) => {
    const data = req.body;
    const title = data.title || data.prize || 'Nagradna igra';
    const slug = await makeUniqueSlug(title);

    const giveawayData: any = {
        id: uuidv4(),
        slug,
        title,
        imageUrl: data.imageUrl,
        description: data.description,
        country: normalizeCountry(data.country) || 'RS',
        category: data.category,
        entryUrl: data.entryUrl,
        platform: data.platform || inferPlatform(data.entryUrl),
        requiresReceipt: data.requiresReceipt ?? false,
        isFree: data.isFree ?? true,
        retailers: normalizeRetailers(data.retailers),
        isFeatured: data.isFeatured ?? false,
        isVerified: data.isVerified ?? false,
        status: data.status ?? 'active',
        entryCount: data.entryCount ?? 0,
    };

    // Optional fields - only include if provided
    if (data.brand) giveawayData.brand = data.brand;
    if (data.brandLogoUrl) giveawayData.brandLogoUrl = data.brandLogoUrl;
    if (data.prize) giveawayData.prize = data.prize;
    if (data.prizeValue) giveawayData.prizeValue = Number(data.prizeValue);
    if (data.currency) giveawayData.currency = data.currency;
    if (data.startDate) giveawayData.startDate = new Date(data.startDate);
    if (data.endDate) giveawayData.endDate = new Date(data.endDate);
    if (data.winnerName) giveawayData.winnerName = data.winnerName;
    if (data.winnerAnnouncedAt) giveawayData.winnerAnnouncedAt = new Date(data.winnerAnnouncedAt);

    const [newGiveaway] = await db.insert(giveaways).values(giveawayData).returning();

    res.status(201).json(newGiveaway);
}));

// Get comments for a giveaway
router.get('/:id/comments', asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const giveawayComments = await db.select()
        .from(comments)
        .where(eq(comments.giveawayId, id))
        .orderBy(desc(comments.createdAt));
    res.json(giveawayComments);
}));

// Post a comment to a giveaway
router.post('/:id/comments', postLimiter, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const result = CommentSchema.safeParse(req.body);

    if (!result.success) {
        throw new ApiError(400, result.error.issues.map(i => i.message).join(', '));
    }

    const [newComment] = await db.insert(comments).values({
        id: uuidv4(),
        giveawayId: id,
        userName: result.data.userName,
        content: result.data.content,
    }).returning();

    res.status(201).json(newComment);
}));

export default router;
