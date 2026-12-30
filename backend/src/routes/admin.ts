import { Router } from 'express';
import { db } from '../db';
import { submissions, giveaways, categories, blogPosts, winnerPosts } from '../db/schema';
import { eq, asc, desc, or, sql } from 'drizzle-orm';
import { requireAdmin } from '../middleware/auth';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { canonicalCategorySlug } from '../utils/categories';
import { inferPlatform } from '../utils/slug';
import { makeUniqueSlug, normalizeRetailers } from '../utils/giveaway';
import { resolveOrCreateBrand } from '../utils/brands';
import { normalizeCountry } from '../utils/countries';
import { blogPostExcerpt, makeUniqueBlogPostSlug } from '../utils/blogPosts';
import { winnerPostExcerpt, makeUniqueWinnerPostSlug } from '../utils/winnerPosts';
import { setGiveawayRewards } from '../utils/rewards';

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

const CreateGiveawaySchema = z.object({
    title: optionalText(200),
    brand: optionalText(100),
    brandId: optionalText(100),
    brandLogoUrl: optionalUrl(),
    imageUrl: optionalUrl(),
    description: optionalText(50000),
    prize: optionalText(200),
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
        prize: validated.prize,
        prizeValue: validated.prizeValue,
        currency: validated.currency,
        country: normalizeCountry(validated.country) || 'RS',
        category,
        entryUrl: validated.entryUrl,
        platform: validated.platform || inferPlatform(validated.entryUrl),
        requiresReceipt: validated.requiresReceipt,
        isFree: validated.isFree,
        retailers: normalizeRetailers(validated.retailers),
        winnerName: validated.winnerName,
        winnerAnnouncedAt: validated.winnerAnnouncedAt,
        startDate,
        endDate,
        isFeatured: validated.isFeatured,
        isVerified: validated.isVerified,
        status: 'active',
        entryCount: 0,
        createdAt: now,
        updatedAt: now,
    }).returning();

    const rewards = await setGiveawayRewards(id, validated.rewards);

    res.status(201).json({ ...newGiveaway, rewards });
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
