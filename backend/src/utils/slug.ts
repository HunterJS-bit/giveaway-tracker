/**
 * Serbian Cyrillic → Latin map. Kept local so slug generation has no extra
 * runtime dependency and works for titles entered in either script.
 */
const CYRILLIC_TO_LATIN: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z',
    и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o',
    п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c',
    ч: 'c', џ: 'dz', ш: 's',
};

const transliterate = (value: string): string =>
    Array.from(value)
        .map((char) => {
            const lower = char.toLowerCase();
            const latin = CYRILLIC_TO_LATIN[lower];
            if (!latin) return char;
            return char === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
        })
        .join('');

/**
 * Create a URL-safe slug from a title. Latin diacritics are stripped, Serbian
 * Cyrillic is transliterated, and everything else becomes a dash.
 */
export const slugify = (value: string, fallback = 'nagradna-igra'): string => {
    const slug = transliterate(String(value || ''))
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80)
        .replace(/-+$/g, '');

    return slug || fallback;
};

/** Detect the participation platform from an entry URL. */
export const inferPlatform = (entryUrl?: string | null): string => {
    const url = String(entryUrl || '').toLowerCase();
    if (url.includes('instagram.com')) return 'Instagram';
    if (url.includes('facebook.com') || url.includes('fb.com')) return 'Facebook';
    if (url.includes('tiktok.com')) return 'TikTok';
    return 'Website';
};
