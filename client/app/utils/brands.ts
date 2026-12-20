export interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
  giveawayCount?: number;
}

/**
 * Mirror the backend slug rules so a plain brand name from a giveaway always
 * lands on the same URL as the canonical brand record.
 */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z',
  и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c',
  ч: 'c', џ: 'dz', ш: 's',
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const slugifyBrand = (value: string): string => {
  const transliterated = Array.from(value)
    .map((char) => {
      const lower = char.toLowerCase();
      const latin = CYRILLIC_TO_LATIN[lower];
      if (!latin) return char;
      return char === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
    })
    .join('');

  return transliterated
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
};

/**
 * Accepts a canonical slug, a brand id, or a display name. Brand ids are
 * passed through because /api/brands/:slug resolves ids as well as slugs.
 */
export const brandPath = (slugOrName?: string | null): string => {
  const value = (slugOrName || '').trim();
  if (!value) return '/brendovi';

  if (UUID_PATTERN.test(value)) {
    return `/brendovi/${encodeURIComponent(value.toLowerCase())}`;
  }

  const slug = slugifyBrand(value) || 'nagradna-igra';
  return `/brendovi/${encodeURIComponent(slug)}`;
};
