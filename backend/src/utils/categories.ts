/**
 * Canonical Serbian category slugs. Legacy English/mixed-case slugs are still
 * accepted by the API and redirected by the client, so old links never break.
 */
export const CATEGORY_SLUGS = {
    tech: 'tehnologija',
    beauty: 'lepota',
    cars: 'automobili',
    travel: 'putovanja',
    food: 'hrana-i-pice',
    gaming: 'gaming',
    fashion: 'moda',
    home: 'dom-i-basta',
} as const;

export const LEGACY_CATEGORY_SLUGS: Record<string, string> = {
    tech: CATEGORY_SLUGS.tech,
    technology: CATEGORY_SLUGS.tech,
    tehnika: CATEGORY_SLUGS.tech,
    elektronika: CATEGORY_SLUGS.tech,
    tehnologija: CATEGORY_SLUGS.tech,
    beauty: CATEGORY_SLUGS.beauty,
    lepota: CATEGORY_SLUGS.beauty,
    cars: CATEGORY_SLUGS.cars,
    car: CATEGORY_SLUGS.cars,
    automobili: CATEGORY_SLUGS.cars,
    travel: CATEGORY_SLUGS.travel,
    putovanja: CATEGORY_SLUGS.travel,
    food: CATEGORY_SLUGS.food,
    hrana: CATEGORY_SLUGS.food,
    'hrana-i-pice': CATEGORY_SLUGS.food,
    gaming: CATEGORY_SLUGS.gaming,
    igre: CATEGORY_SLUGS.gaming,
    fashion: CATEGORY_SLUGS.fashion,
    moda: CATEGORY_SLUGS.fashion,
    home: CATEGORY_SLUGS.home,
    kucanstvo: CATEGORY_SLUGS.home,
    kućanstvo: CATEGORY_SLUGS.home,
    'dom-i-basta': CATEGORY_SLUGS.home,
};

/** Resolve a legacy or display value to the canonical category slug. */
export const canonicalCategorySlug = (value: string): string => {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) return '';
    return LEGACY_CATEGORY_SLUGS[normalized] || value.trim();
};
