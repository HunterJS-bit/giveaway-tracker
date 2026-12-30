import { Router } from 'express';
import { db } from '../db';
import { submissions, giveaways, categories, blogPosts, winnerPosts, comments, giveawayRewards } from '../db/schema';
import { eq, asc, desc, and, or, sql, count } from 'drizzle-orm';
import { requireAdmin } from '../middleware/auth';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { canonicalCategorySlug } from '../utils/categories';
import { inferPlatform } from '../utils/slug';
import { makeUniqueSlug, normalizeRetailers } from '../utils/giveaway';
import { resolveOrCreateBrand, attachBrandSlugs } from '../utils/brands';
import { normalizeCountry } from '../utils/countries';
import { blogPostExcerpt, makeUniqueBlogPostSlug } from '../utils/blogPosts';
import { winnerPostExcerpt, makeUniqueWinnerPostSlug } from '../utils/winnerPosts';
import { setGiveawayRewards, getRewardsForGiveawayIds } from '../utils/rewards';

const router = Router();

// --- Admin Giveaway Creation ---
// All fields are optional: the admin form can be submitted with partial data
// and missing/blank values fall back to sensible defaults.
const blankToUndefined = (val: unknown) => {
    // HTML form inputs submit empty strings when left blank — treat as missing
    if (typeof val === 'string' && val.trim() === '') return undefined;
    return val;
};

const optionalText = (max: number, fallback = '') =>
    z.preprocess(blankToUndefined, z.string().max(max).optional().default(fallback));

const optionalUrl = (fallback = '') =>
    z.preprocess(blankToUndefined, z.string().url().optional().default(fallback));

const optionalDate = z.preprocess(blankToUndefined, z.coerce.date().optional());

const nullableText = (max: number) =>
    z.preprocess(blankToUndefined, z.string().trim().max(max).nullable().optional().default(null));

const CreateGiveawaySchema = z.object({
    title: optionalText(200),
    brand: optionalText(100),
    brandId: optionalText(100),
    brandLogoUrl: optionalUrl(),
    imageUrl: optionalUrl(),
    description: optionalText(50000),
    prize: optionalText(2000),
    prizeValue: z.preprocess(blankToUndefined, z.coerce.number().nonnegative().optional().default(0)),
    currency: optionalText(10, 'RSD'),
    country: optionalText(10, 'RS'),
    category: optionalText(50),
    entryUrl: optionalUrl(),
    startDate: optionalDate,
    endDate: optionalDate,
    isFeatured: z.boolean().default(false),
    isVerified: z.boolean().default(false),
    platform: optionalText(30, 'Website'),
    requiresReceipt: z.boolean().default(false),
    isFree: z.boolean().default(true),
    retailers: z.union([z.array(z.string()), z.string()]).optional(),
    rewards: z.union([z.array(z.string()), z.string()]).optional(),
    winnerName: optionalText(150),
    winnerAnnouncedAt: optionalDate,
    status: z.preprocess(blankToUndefined, z.enum(['active', 'expired']).optional()),
    howToEnter: nullableText(5000),
    entryMechanic: nullableText(500),
    ageLimit: nullableText(100),
    residencyLimit: nullableText(300),
    winnerAnnouncementInfo: nullableText(1000),
    officialRulesUrl: optionalUrl(),
    lastVerifiedAt: optionalDate,
});

// Giveaways are linked to categories by their slug (e.g. "Tech"), because
// filtering, counts and category pages all compare against the slug. Accept a
// slug or a display name from the admin form and always store the slug.
const resolveCategorySlug = async (input: string): Promise<string> => {
    const value = input.trim();
    if (!value) return '';

    const [match] = await db
        .select({ slug: categories.slug })
        .from(categories)
        .where(or(
            sql`lower(${categories.slug}) = lower(${value})`,
            sql`lower(${categories.name}) = lower(${value})`,
        ));

    // Unknown category: map legacy English/alias values, otherwise keep the
    // value as-is so nothing is silently dropped.
    return match?.slug ?? canonicalCategorySlug(value);
};

router.post('/giveaways', requireAdmin as any, asyncHandler(async (req, res) => {
    const result = CreateGiveawaySchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }
    const validated = result.data;

    const now = new Date();
    const startDate = validated.startDate ?? now;
    // An omitted end date means the giveaway has no deadline (stored as NULL).
    const endDate = validated.endDate ?? null;

    // Fall back to the prize name, then a generic title, when no title is given
    const title = validated.title || validated.prize || 'Nagradna igra';

    // Store the canonical category slug so the giveaway shows up in filters,
    // category pages and category counts.
    const category = await resolveCategorySlug(validated.category);

    const id = uuidv4();
    const slug = await makeUniqueSlug(title);

    const resolvedBrand = await resolveOrCreateBrand({
        id: validated.brandId,
        name: validated.brand,
        logoUrl: validated.brandLogoUrl,
    });

    const [newGiveaway] = await db.insert(giveaways).values({
        id,
        slug,
        title,
        brand: resolvedBrand?.name || validated.brand,
        brandLogoUrl: resolvedBrand?.logoUrl || validated.brandLogoUrl,
        brandId: resolvedBrand?.id,
        imageUrl: validated.imageUrl,
        description: validated.description,
        prize: validated.prize || null,
        prizeValue: validated.prizeValue,
        currency: validated.currency,
        country: normalizeCountry(validated.country) || 'RS',
        category,
        entryUrl: validated.entryUrl,
        platform: validated.platform || inferPlatform(validated.entryUrl),
        requiresReceipt: validated.requiresReceipt,
        isFree: validated.isFree,
        retailers: normalizeRetailers(validated.retailers),
        winnerName: validated.winnerName || null,
        winnerAnnouncedAt: validated.winnerAnnouncedAt ?? null,
        howToEnter: validated.howToEnter || null,
        entryMechanic: validated.entryMechanic || null,
        ageLimit: validated.ageLimit || null,
        residencyLimit: validated.residencyLimit || null,
        winnerAnnouncementInfo: validated.winnerAnnouncementInfo || null,
        officialRulesUrl: validated.officialRulesUrl || null,
        lastVerifiedAt: validated.lastVerifiedAt ?? now,
        startDate,
        endDate,
        isFeatured: validated.isFeatured,
        isVerified: validated.isVerified,
        status: validated.status || 'active',
        entryCount: 0,
        createdAt: now,
        updatedAt: now,
    }).returning();

    const rewards = await setGiveawayRewards(id, validated.rewards);
    const [withBrand] = await attachBrandSlugs([{ ...newGiveaway, rewards }]);

    res.status(201).json(withBrand);
}));

// Admin list of all giveaways (any status, including past end dates) for editing/deleting.
router.get('/giveaways', requireAdmin as any, asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '50'), 10) || 50, 1), 200);
    const offset = Math.max(parseInt(String(req.query.offset || '0'), 10) || 0, 0);
    const search = String(req.query.search || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const categoryFilter = String(req.query.category || '').trim();

    const filters = [];
    if (search) {
        const like = `%${search}%`;
        filters.push(or(
            sql`${giveaways.title} ILIKE ${like}`,
            sql`${giveaways.brand} ILIKE ${like}`,
        ));
    }
    if (statusFilter === 'active' || statusFilter === 'expired') {
        filters.push(eq(giveaways.status, statusFilter));
    }
    if (categoryFilter) {
        filters.push(eq(giveaways.category, categoryFilter));
    }
    const where = filters.length ? and(...filters) : undefined;

    const [countResult] = await db.select({ count: count() }).from(giveaways).where(where);
    const totalCount = countResult?.count ?? 0;

    const rows = await db.select().from(giveaways)
        .where(where)
        .orderBy(desc(giveaways.createdAt), desc(giveaways.id))
        .limit(limit)
        .offset(offset);

    const rewardMap = await getRewardsForGiveawayIds(rows.map(r => r.id));
    const data = await attachBrandSlugs(rows.map(r => ({ ...r, rewards: rewardMap.get(r.id) || [] })));
    res.json({ data, totalCount });
}));

router.get('/giveaways/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [existing] = await db.select().from(giveaways).where(eq(giveaways.id, id)).limit(1);
    if (!existing) throw new ApiError(404, 'Nagradna igra nije pronađena');

    const rewardMap = await getRewardsForGiveawayIds([existing.id]);
    const [withBrand] = await attachBrandSlugs([{ ...existing, rewards: rewardMap.get(existing.id) || [] }]);
    res.json(withBrand);
}));

const hasOwn = (obj: unknown, key: string) => Object.prototype.hasOwnProperty.call(obj, key);

router.put('/giveaways/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const result = CreateGiveawaySchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }
    const validated = result.data;

    const [existing] = await db.select().from(giveaways).where(eq(giveaways.id, id)).limit(1);
    if (!existing) throw new ApiError(404, 'Nagradna igra nije pronađena');

    const now = new Date();
    const title = validated.title || existing.title || 'Nagradna igra';
    // Keep the existing public slug stable for SEO; generate one only if missing.
    const slug = existing.slug || await makeUniqueSlug(title);

    const category = hasOwn(req.body, 'category') && validated.category
        ? await resolveCategorySlug(validated.category)
        : existing.category;

    const brandChanged = hasOwn(req.body, 'brand') || hasOwn(req.body, 'brandId') || hasOwn(req.body, 'brandLogoUrl');
    const resolvedBrand = brandChanged
        ? await resolveOrCreateBrand({
            id: validated.brandId,
            name: validated.brand,
            logoUrl: validated.brandLogoUrl,
        })
        : null;

    const nullableTextUpdate = (key: string, current: string | null, next: string | null | undefined) =>
        hasOwn(req.body, key) ? (next || null) : current;

    const [updated] = await db.update(giveaways).set({
        title,
        slug,
        brand: brandChanged ? (resolvedBrand?.name || validated.brand || null) : existing.brand,
        brandLogoUrl: brandChanged ? (resolvedBrand?.logoUrl || validated.brandLogoUrl || null) : existing.brandLogoUrl,
        brandId: brandChanged ? (resolvedBrand?.id || null) : existing.brandId,
        imageUrl: validated.imageUrl || existing.imageUrl,
        description: hasOwn(req.body, 'description') ? validated.description : existing.description,
        prize: hasOwn(req.body, 'prize') ? (validated.prize || null) : existing.prize,
        prizeValue: hasOwn(req.body, 'prizeValue') ? validated.prizeValue : existing.prizeValue,
        currency: validated.currency || existing.currency || 'RSD',
        country: normalizeCountry(validated.country) || existing.country || 'RS',
        category,
        entryUrl: validated.entryUrl || existing.entryUrl,
        platform: validated.platform || existing.platform || inferPlatform(validated.entryUrl || existing.entryUrl),
        requiresReceipt: hasOwn(req.body, 'requiresReceipt') ? validated.requiresReceipt : existing.requiresReceipt,
        isFree: hasOwn(req.body, 'isFree') ? validated.isFree : existing.isFree,
        retailers: hasOwn(req.body, 'retailers') ? normalizeRetailers(validated.retailers) : existing.retailers,
        winnerName: hasOwn(req.body, 'winnerName') ? (validated.winnerName || null) : existing.winnerName,
        winnerAnnouncedAt: hasOwn(req.body, 'winnerAnnouncedAt') ? (validated.winnerAnnouncedAt ?? null) : existing.winnerAnnouncedAt,
        howToEnter: nullableTextUpdate('howToEnter', existing.howToEnter, validated.howToEnter),
        entryMechanic: nullableTextUpdate('entryMechanic', existing.entryMechanic, validated.entryMechanic),
        ageLimit: nullableTextUpdate('ageLimit', existing.ageLimit, validated.ageLimit),
        residencyLimit: nullableTextUpdate('residencyLimit', existing.residencyLimit, validated.residencyLimit),
        winnerAnnouncementInfo: nullableTextUpdate('winnerAnnouncementInfo', existing.winnerAnnouncementInfo, validated.winnerAnnouncementInfo),
        officialRulesUrl: hasOwn(req.body, 'officialRulesUrl') ? (validated.officialRulesUrl || null) : existing.officialRulesUrl,
        lastVerifiedAt: hasOwn(req.body, 'lastVerifiedAt') ? (validated.lastVerifiedAt ?? null) : existing.lastVerifiedAt,
        startDate: validated.startDate ?? existing.startDate ?? now,
        endDate: hasOwn(req.body, 'endDate') ? (validated.endDate ?? null) : existing.endDate,
        isFeatured: hasOwn(req.body, 'isFeatured') ? validated.isFeatured : existing.isFeatured,
        isVerified: hasOwn(req.body, 'isVerified') ? validated.isVerified : existing.isVerified,
        status: validated.status || existing.status || 'active',
        updatedAt: now,
    }).where(eq(giveaways.id, id)).returning();

    let updatedRewards: { id: string; name: string; slug: string }[];
    if (hasOwn(req.body, 'rewards')) {
        updatedRewards = await setGiveawayRewards(id, validated.rewards);
    } else {
        updatedRewards = (await getRewardsForGiveawayIds([id])).get(id) || [];
    }

    const [withBrand] = await attachBrandSlugs([{ ...updated, rewards: updatedRewards }]);
    res.json(withBrand);
}));

router.delete('/giveaways/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };

    const deleted = await db.transaction(async (tx) => {
        // comments.giveaway_id has no ON DELETE CASCADE, so clean dependents first.
        await tx.delete(comments).where(eq(comments.giveawayId, id));
        await tx.delete(giveawayRewards).where(eq(giveawayRewards.giveawayId, id));
        return tx.delete(giveaways)
            .where(eq(giveaways.id, id))
            .returning({ id: giveaways.id });
    });

    if (!deleted.length) throw new ApiError(404, 'Nagradna igra nije pronađena');
    res.json({ success: true });
}));

// --- Admin Blog Posts ---
const CreateBlogPostSchema = z.object({
    title: z.string().trim().min(1, 'Naslov je obavezan').max(200),
    body: z.string().trim().min(1, 'Tekst objave je obavezan').max(100000),
    createdAt: optionalDate,
    published: z.boolean().default(true),
});

const UpdateBlogPostSchema = CreateBlogPostSchema;

const blogPostSummary = (post: typeof blogPosts.$inferSelect) => ({
    ...post,
    excerpt: blogPostExcerpt(post.body),
});

router.get('/blog-posts', requireAdmin as any, asyncHandler(async (_req, res) => {
    const rows = await db.select().from(blogPosts)
        .orderBy(desc(blogPosts.createdAt), desc(blogPosts.id));
    res.json(rows.map(blogPostSummary));
}));

router.get('/blog-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
    if (!post) throw new ApiError(404, 'Objava nije pronađena');
    res.json(post);
}));

router.post('/blog-posts', requireAdmin as any, asyncHandler(async (req, res) => {
    const result = CreateBlogPostSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }

    const validated = result.data;
    const now = new Date();
    const [post] = await db.insert(blogPosts).values({
        id: uuidv4(),
        slug: await makeUniqueBlogPostSlug(validated.title),
        title: validated.title,
        body: validated.body,
        published: validated.published,
        createdAt: validated.createdAt ?? now,
        updatedAt: now,
    }).returning();

    res.status(201).json(post);
}));

router.put('/blog-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const result = UpdateBlogPostSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }

    const validated = result.data;
    const [post] = await db.update(blogPosts)
        .set({
            title: validated.title,
            body: validated.body,
            published: validated.published,
            createdAt: validated.createdAt ?? new Date(),
            updatedAt: new Date(),
        })
        .where(eq(blogPosts.id, id))
        .returning();

    if (!post) throw new ApiError(404, 'Objava nije pronađena');
    res.json(post);
}));

router.delete('/blog-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [deleted] = await db.delete(blogPosts)
        .where(eq(blogPosts.id, id))
        .returning({ id: blogPosts.id });

    if (!deleted) throw new ApiError(404, 'Objava nije pronađena');
    res.json({ success: true });
}));

// --- Admin Winner Posts ---
const winnerLinkField = z.preprocess(
    blankToUndefined,
    z.string().trim().max(500)
        .refine((value) => {
            if (/^\/(?!\/)/.test(value)) return true;
            try {
                const url = new URL(value);
                return url.protocol === 'http:' || url.protocol === 'https:';
            } catch {
                return false;
            }
        }, 'Link mora biti http(s) URL ili interni put koji počinje sa /.')
        .optional()
        .default(''),
);

const CreateWinnerPostSchema = z.object({
    title: z.string().trim().min(1, 'Naslov je obavezan').max(200),
    body: z.string().trim().min(1, 'Tekst objave je obavezan').max(100000),
    giveawayUrl: winnerLinkField,
    announcementUrl: winnerLinkField,
    createdAt: optionalDate,
    published: z.boolean().default(true),
});

const UpdateWinnerPostSchema = CreateWinnerPostSchema;

const winnerPostSummary = (post: typeof winnerPosts.$inferSelect) => ({
    ...post,
    excerpt: winnerPostExcerpt(post.body),
});

router.get('/winner-posts', requireAdmin as any, asyncHandler(async (_req, res) => {
    const rows = await db.select().from(winnerPosts)
        .orderBy(desc(winnerPosts.createdAt), desc(winnerPosts.id));
    res.json(rows.map(winnerPostSummary));
}));

router.get('/winner-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [post] = await db.select().from(winnerPosts).where(eq(winnerPosts.id, id)).limit(1);
    if (!post) throw new ApiError(404, 'Objava dobitnika nije pronađena');
    res.json(post);
}));

router.post('/winner-posts', requireAdmin as any, asyncHandler(async (req, res) => {
    const result = CreateWinnerPostSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }

    const validated = result.data;
    const now = new Date();
    const [post] = await db.insert(winnerPosts).values({
        id: uuidv4(),
        slug: await makeUniqueWinnerPostSlug(validated.title),
        title: validated.title,
        body: validated.body,
        giveawayUrl: validated.giveawayUrl || null,
        announcementUrl: validated.announcementUrl || null,
        published: validated.published,
        createdAt: validated.createdAt ?? now,
        updatedAt: now,
    }).returning();

    res.status(201).json(post);
}));

router.put('/winner-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const result = UpdateWinnerPostSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues.map(i => `${i.path.join('.') || 'form'}: ${i.message}`).join('; ');
        throw new ApiError(400, `Neispravni podaci: ${issues}`);
    }

    const validated = result.data;
    const [post] = await db.update(winnerPosts)
        .set({
            title: validated.title,
            body: validated.body,
            giveawayUrl: validated.giveawayUrl || null,
            announcementUrl: validated.announcementUrl || null,
            published: validated.published,
            createdAt: validated.createdAt ?? new Date(),
            updatedAt: new Date(),
        })
        .where(eq(winnerPosts.id, id))
        .returning();

    if (!post) throw new ApiError(404, 'Objava dobitnika nije pronađena');
    res.json(post);
}));

router.delete('/winner-posts/:id', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [deleted] = await db.delete(winnerPosts)
        .where(eq(winnerPosts.id, id))
        .returning({ id: winnerPosts.id });

    if (!deleted) throw new ApiError(404, 'Objava dobitnika nije pronađena');
    res.json({ success: true });
}));

// --- Admin Submissions Management ---
router.get('/submissions', requireAdmin as any, asyncHandler(async (req, res) => {
    const allSubmissions = await db.select().from(submissions).where(eq(submissions.status, 'pending')).orderBy(asc(submissions.createdAt));
    res.json(allSubmissions);
}));

router.post('/submissions/:id/approve', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [updated] = await db.update(submissions).set({ status: 'approved', updatedAt: new Date() }).where(eq(submissions.id, id)).returning();
    if (!updated) throw new ApiError(404, 'Submission not found');
    res.json(updated);
}));

router.post('/submissions/:id/reject', requireAdmin as any, asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const [updated] = await db.update(submissions).set({ status: 'rejected', updatedAt: new Date() }).where(eq(submissions.id, id)).returning();
    if (!updated) throw new ApiError(404, 'Submission not found');
    res.json(updated);
}));

export default router;
