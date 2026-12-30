import { eq, inArray, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import { rewards, giveawayRewards } from '../db/schema';
import { slugify } from './slug';

const cleanName = (value?: string | null) => (value || '').trim().replace(/\s+/g, ' ');

export const normalizeRewardNames = (input: unknown): string[] => {
    const raw = Array.isArray(input)
        ? input
        : typeof input === 'string'
            ? input.split(/[\n,]/)
            : [];

    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
        const name = cleanName(typeof item === 'string' ? item : '');
        if (!name) continue;
        const key = name.toLocaleLowerCase('sr');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(name);
    }
    return out;
};

export const makeUniqueRewardSlug = async (name: string, excludeId?: string): Promise<string> => {
    const base = slugify(name) || `nagrada-${uuidv4().slice(0, 8)}`;
    let candidate = base;
    let suffix = 2;

    while (true) {
        const [existing] = await db
            .select({ id: rewards.id })
            .from(rewards)
            .where(eq(rewards.slug, candidate));

        if (!existing || existing.id === excludeId) return candidate;
        candidate = `${base}-${suffix++}`;
    }
};

export const resolveOrCreateReward = async (nameInput: string): Promise<{ id: string; name: string; slug: string } | null> => {
    const name = cleanName(nameInput);
    if (!name) return null;

    const [byName] = await db.select().from(rewards)
        .where(sql`lower(${rewards.name}) = lower(${name})`);
    if (byName) {
        return { id: byName.id, name: byName.name, slug: byName.slug };
    }

    const slug = await makeUniqueRewardSlug(name);
    const [created] = await db.insert(rewards).values({
        id: uuidv4(),
        slug,
        name,
        createdAt: new Date(),
        updatedAt: new Date(),
    }).returning();

    return { id: created.id, name: created.name, slug: created.slug };
};

export const setGiveawayRewards = async (giveawayId: string, input: unknown): Promise<{ id: string; name: string; slug: string }[]> => {
    const names = normalizeRewardNames(input);
    const resolved: { id: string; name: string; slug: string }[] = [];

    for (const name of names) {
        const reward = await resolveOrCreateReward(name);
        if (reward) resolved.push(reward);
    }

    await db.delete(giveawayRewards).where(eq(giveawayRewards.giveawayId, giveawayId));

    if (resolved.length > 0) {
        const now = new Date();
        await db.insert(giveawayRewards).values(
            resolved.map((reward) => ({
                giveawayId,
                rewardId: reward.id,
                createdAt: now,
            }))
        ).onConflictDoNothing();
    }

    return resolved;
};

export const getRewardsForGiveawayIds = async (giveawayIds: string[]): Promise<Map<string, { id: string; name: string; slug: string }[]>> => {
    const map = new Map<string, { id: string; name: string; slug: string }[]>();
    if (giveawayIds.length === 0) return map;

    const rows = await db
        .select({
            giveawayId: giveawayRewards.giveawayId,
            id: rewards.id,
            name: rewards.name,
            slug: rewards.slug,
        })
        .from(giveawayRewards)
        .innerJoin(rewards, eq(giveawayRewards.rewardId, rewards.id))
        .where(inArray(giveawayRewards.giveawayId, giveawayIds));

    for (const row of rows) {
        const list = map.get(row.giveawayId) || [];
        list.push({ id: row.id, name: row.name, slug: row.slug });
        map.set(row.giveawayId, list);
    }

    // stable name sort per giveaway
    for (const [key, list] of map) {
        list.sort((a, b) => a.name.localeCompare(b.name, 'sr'));
        map.set(key, list);
    }

    return map;
};
