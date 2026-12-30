import { Router } from 'express';
import { and, desc, eq, gt, ilike, isNull, or, sql, count } from 'drizzle-orm';
import { db } from '../db';
import { brands, giveaways } from '../db/schema';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { requireAdmin } from '../middleware/auth';
import { resolveOrCreateBrand, attachBrandSlugs } from '../utils/brands';
import { getRewardsForGiveawayIds } from '../utils/rewards';
import { slugify } from '../utils/slug';

const router = Router();

// List brands for public listing and admin pickers.
router.get('/', asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '100'), 10) || 100, 1), 200);
    const offset = Math.max(parseInt(String(req.query.offset || '0'), 10) || 0, 0);

    const now = new Date();
    const where = search ? ilike(brands.name, `%${search}%`) : undefined;

    const rows = await db
        .select({
            id: brands.id,
            slug: brands.slug,
            name: brands.name,
            logoUrl: brands.logoUrl,
            createdAt: brands.createdAt,
            // Count active giveaways linked by brandId or legacy brand name.
            giveawayCount: sql<number>`count(distinct case
                when ${giveaways.id} is not null
                 and ${giveaways.status} = 'active'
                 and (${giveaways.endDate} is null or ${giveaways.endDate} > ${now})
                then ${giveaways.id} end)`.mapWith(Number),
        })
        .from(brands)
        .leftJoin(giveaways, or(
            eq(giveaways.brandId, brands.id),
            and(isNull(giveaways.brandId), sql`lower(${giveaways.brand}) = lower(${brands.name})`),
        ))
        .where(where)
        .groupBy(brands.id, brands.slug, brands.name, brands.logoUrl, brands.createdAt)
        .orderBy(desc(sql<number>`count(distinct case
                when ${giveaways.id} is not null
                 and ${giveaways.status} = 'active'
                 and (${giveaways.endDate} is null or ${giveaways.endDate} > ${now})
                then ${giveaways.id} end)`), sql`lower(${brands.name}) asc`)
        .limit(limit)
        .offset(offset);

    const [total] = await db
        .select({ count: count() })
        .from(brands)
        .where(where);

    res.json({ data: rows, totalCount: total?.count ?? 0 });
}));

// Get a single brand with its giveaways.
router.get('/:slug', asyncHandler(async (req, res) => {
    const { slug } = req.params as { slug: string };
    const normalized = slugify(slug);
    let [brand] = await db.select().from(brands)
        .where(or(eq(brands.slug, slug), eq(brands.id, slug), eq(brands.slug, normalized)));

    // Backward compat: older giveaways may have a brand name but no brands row.
    if (!brand) {
        const [byName] = await db.select({
            name: giveaways.brand,
            logoUrl: giveaways.brandLogoUrl,
        }).from(giveaways)
            .where(and(
                sql`${giveaways.brand} is not null`,
                sql`trim(${giveaways.brand}) <> ''`,
                or(
                    sql`lower(${giveaways.brand}) = lower(${slug.replace(/-/g, ' ')})`,
                    sql`lower(regexp_replace(${giveaways.brand}, '[^a-zA-Z0-9]+', '-', 'g')) = lower(${normalized})`,
                ),
            ))
            .limit(1);

        if (byName?.name) {
            brand = {
                id: '',
                slug: normalized || slug,
                name: byName.name,
                logoUrl: byName.logoUrl,
                createdAt: new Date(),
                updatedAt: new Date(),
            } as any;
        }
    }

    if (!brand) throw new ApiError(404, 'Brend nije pronađen');

    const now = new Date();
    const brandMatch = or(
        eq(giveaways.brandId, brand.id),
        and(isNull(giveaways.brandId), sql`lower(${giveaways.brand}) = lower(${brand.name})`),
    );

    const active = await db.select().from(giveaways)
        .where(and(brandMatch, eq(giveaways.status, 'active'), or(isNull(giveaways.endDate), gt(giveaways.endDate, now))))
        .orderBy(desc(giveaways.isFeatured), desc(giveaways.createdAt));

    const expired = await db.select().from(giveaways)
        .where(and(brandMatch, or(eq(giveaways.status, 'expired'), and(sql`${giveaways.endDate} is not null`, sql`${giveaways.endDate} < ${now}`))))
        .orderBy(desc(giveaways.endDate))
        .limit(12);

    const rewardMap = await getRewardsForGiveawayIds([...active, ...expired].map(g => g.id));
    const withRewards = (rows: typeof active) => rows.map(g => ({ ...g, rewards: rewardMap.get(g.id) || [] }));
    const [activeOut, expiredOut] = await Promise.all([
        attachBrandSlugs(withRewards(active)),
        attachBrandSlugs(withRewards(expired)),
    ]);

    res.json({ brand, giveaways: activeOut, expiredGiveaways: expiredOut, totalCount: active.length });
}));

// Admin: create/find a brand explicitly.
router.post('/', requireAdmin as any, asyncHandler(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const logoUrl = String(req.body?.logoUrl || '').trim();
    if (!name) throw new ApiError(400, 'Naziv brenda je obavezan');

    const brand = await resolveOrCreateBrand({ name, logoUrl });
    res.status(201).json(brand);
}));

export default router;
