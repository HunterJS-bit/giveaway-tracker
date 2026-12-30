import 'dotenv/config';
import pg from 'pg';

const { Client } = pg;

async function main() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        console.error('[pre-migrate] DATABASE_URL is not set');
        process.exit(1);
    }

    const client = new Client({ connectionString });
    await client.connect();
    try {
        // Pre-create announcement_url on an existing winner_posts table so that
        // `drizzle-kit push` sees only the removal of winner_name instead of an
        // ambiguous drop+create pair. Without this, drizzle-kit prompts
        // "created or renamed?" interactively even with --force, which hangs or
        // silently aborts non-interactive container startup.
        await client.query(`
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.tables
                    WHERE table_schema = 'public' AND table_name = 'winner_posts'
                ) THEN
                    ALTER TABLE winner_posts ADD COLUMN IF NOT EXISTS announcement_url text;
                END IF;
            END $$;
        `);
        // Pre-create nullable giveaway detail columns on an existing database
        // so `drizzle-kit push --force` never hits an interactive prompt.
        await client.query(`
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.tables
                    WHERE table_schema = 'public' AND table_name = 'giveaways'
                ) THEN
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS how_to_enter text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS entry_mechanic text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS age_limit text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS residency_limit text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS winner_announcement_info text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS official_rules_url text;
                    ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS last_verified_at timestamp;
                END IF;
            END $$;
        `);
        console.log('[pre-migrate] OK');
    } finally {
        await client.end();
    }
}

main().catch((error) => {
    console.error('[pre-migrate] Failed:', error);
    process.exit(1);
});
