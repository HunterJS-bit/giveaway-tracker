const COUNTRY_CODES = ['RS', 'HR', 'BA', 'ME', 'MK'] as const;

const COUNTRY_ALIASES: Record<string, string> = {
    rs: 'RS',
    srbija: 'RS',
    serbia: 'RS',
    'republika srbija': 'RS',

    hr: 'HR',
    hrvatska: 'HR',
    croatia: 'HR',

    ba: 'BA',
    bih: 'BA',
    'bosna i hercegovina': 'BA',
    bosnia: 'BA',
    'bosnia and herzegovina': 'BA',

    me: 'ME',
    'crna gora': 'ME',
    montenegro: 'ME',

    mk: 'MK',
    makedonija: 'MK',
    'severna makedonija': 'MK',
    'sjeverna makedonija': 'MK',
    'north macedonia': 'MK',
};

/**
 * Normalize admin/scraper input to the ISO-style code used by country hubs.
 * Accepts codes, country names, and URL slugs so a legacy value such as
 * "Hrvatska" still lands in /drzava/hrvatska.
 */
export const normalizeCountry = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;

    const cleaned = value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!cleaned) return null;

    const upper = cleaned.toUpperCase();
    if ((COUNTRY_CODES as readonly string[]).includes(upper)) return upper;

    return COUNTRY_ALIASES[cleaned] ?? null;
};
