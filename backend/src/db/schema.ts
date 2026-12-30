import { pgTable, text, timestamp, boolean, doublePrecision, integer, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
    id: text('id').primaryKey(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash'),
    googleId: text('google_id').unique(),
    role: text('role').default('user').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
    return {
        emailIdx: uniqueIndex('user_email_idx').on(table.email),
        googleIdIdx: uniqueIndex('user_google_id_idx').on(table.googleId),
    };
});

export const categories = pgTable('categories', {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('category_slug_idx').on(table.slug),
    };
});

export const brands = pgTable('brands', {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    logoUrl: text('logo_url'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('brand_slug_idx').on(table.slug),
        nameIdx: index('brand_name_idx').on(table.name),
    };
});

export const rewards = pgTable('rewards', {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('reward_slug_idx').on(table.slug),
        nameIdx: index('reward_name_idx').on(table.name),
    };
});

export const giveawayRewards = pgTable('giveaway_rewards', {
    giveawayId: text('giveaway_id').references(() => giveaways.id, { onDelete: 'cascade' }).notNull(),
    rewardId: text('reward_id').references(() => rewards.id, { onDelete: 'cascade' }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
    return {
        pk: uniqueIndex('giveaway_reward_pk').on(table.giveawayId, table.rewardId),
        giveawayIdx: index('giveaway_reward_giveaway_idx').on(table.giveawayId),
        rewardIdx: index('giveaway_reward_reward_idx').on(table.rewardId),
    };
});

export const blogPosts = pgTable('blog_posts', {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    published: boolean('published').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('blog_post_slug_idx').on(table.slug),
        createdAtIdx: index('blog_post_created_at_idx').on(table.createdAt),
    };
});

export const winnerPosts = pgTable('winner_posts', {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    // Optional link to the giveaway on this site (full URL or /nagradne-igre/...).
    giveawayUrl: text('giveaway_url'),
    // Optional link to the original external post announcing the winners.
    announcementUrl: text('announcement_url'),
    published: boolean('published').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('winner_post_slug_idx').on(table.slug),
        createdAtIdx: index('winner_post_created_at_idx').on(table.createdAt),
    };
});

export const submissions = pgTable('submissions', {
    id: text('id').primaryKey(),
    url: text('url').notNull(),
    status: text('status').default('pending').notNull(), // pending, approved, rejected
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const giveaways = pgTable('giveaways', {
    id: text('id').primaryKey(),
    // Public, human-readable identifier used by /nagradne-igre/{slug}. Nullable
    // so an existing database can be migrated and backfilled without downtime.
    slug: text('slug'),
    title: text('title').notNull(),
    brand: text('brand'),
    brandLogoUrl: text('brand_logo_url'),
    brandId: text('brand_id').references(() => brands.id),
    imageUrl: text('image_url').notNull(),
    description: text('description').notNull(),
    prize: text('prize'),
    prizeValue: doublePrecision('prize_value'),
    currency: text('currency'),
    country: text('country').notNull(),
    category: text('category').notNull(),
    entryUrl: text('entry_url').notNull(),
    // Where participation happens (Instagram, Facebook, TikTok, Website).
    platform: text('platform').default('Website').notNull(),
    requiresReceipt: boolean('requires_receipt').default(false).notNull(),
    isFree: boolean('is_free').default(true).notNull(),
    // Store slugs, e.g. ["lidl", "maxi"], for /trgovinski-lanci/{slug} hubs.
    retailers: text('retailers').array().default([]).notNull(),
    winnerName: text('winner_name'),
    winnerAnnouncedAt: timestamp('winner_announced_at'),
    // Admin-managed detail facts (all optional; public pages fall back to
    // general guidance when a field has not been filled in yet).
    howToEnter: text('how_to_enter'),
    entryMechanic: text('entry_mechanic'),
    ageLimit: text('age_limit'),
    residencyLimit: text('residency_limit'),
    winnerAnnouncementInfo: text('winner_announcement_info'),
    officialRulesUrl: text('official_rules_url'),
    lastVerifiedAt: timestamp('last_verified_at'),
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    isFeatured: boolean('is_featured').default(false).notNull(),
    isVerified: boolean('is_verified').default(false).notNull(),
    status: text('status').default('active').notNull(), // active, expired, verified
    entryCount: integer('entry_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        slugIdx: uniqueIndex('giveaway_slug_idx').on(table.slug),
        endDateIdx: index('end_date_idx').on(table.endDate),
        isFeaturedIdx: index('is_featured_idx').on(table.isFeatured),
        countryIdx: index('country_idx').on(table.country),
        categoryStatusIdx: index('category_status_idx').on(table.category, table.status),
        statusIsFeaturedIdx: index('status_is_featured_idx').on(table.status, table.isFeatured),
        platformIdx: index('giveaway_platform_idx').on(table.platform),
        receiptIdx: index('giveaway_receipt_idx').on(table.requiresReceipt),
        freeIdx: index('giveaway_free_idx').on(table.isFree),
        winnerIdx: index('giveaway_winner_idx').on(table.winnerName),
        brandIdIdx: index('giveaway_brand_id_idx').on(table.brandId),
    };
});

export const comments = pgTable('comments', {
    id: text('id').primaryKey(),
    giveawayId: text('giveaway_id').references(() => giveaways.id).notNull(),
    userName: text('user_name').notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
    return {
        giveawayIdIdx: index('comment_giveaway_id_idx').on(table.giveawayId),
    };
});

export const contactMessages = pgTable('contact_messages', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    subject: text('subject').notNull(),
    message: text('message').notNull(),
    status: text('status').default('unread').notNull(), // unread, read, replied
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
    return {
        statusIdx: index('contact_status_idx').on(table.status),
        createdAtIdx: index('contact_created_at_idx').on(table.createdAt),
    };
});
