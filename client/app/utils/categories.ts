import type { Category } from '~/composables/useCategories';

// Fallbacks for giveaways whose category value predates the categories table
// or was imported with a Serbian slug. Values in the categories table win.
const CATEGORY_LABELS: Record<string, string> = {
  tech: 'Tehnologija',
  technology: 'Tehnologija',
  tehnika: 'Tehnika',
  elektronika: 'Tehnologija',
  tehnologija: 'Tehnologija',
  beauty: 'Lepota',
  lepota: 'Lepota',
  cars: 'Automobili',
  car: 'Automobili',
  automobili: 'Automobili',
  travel: 'Putovanja',
  putovanja: 'Putovanja',
  food: 'Hrana i Piće',
  hrana: 'Hrana i Piće',
  'hrana-i-pice': 'Hrana i Piće',
  gaming: 'Gaming',
  igre: 'Gaming',
  fashion: 'Moda',
  moda: 'Moda',
  home: 'Dom i Bašta',
  kucanstvo: 'Dom i Bašta',
  'dom-i-basta': 'Dom i Bašta',
};

const CATEGORY_ICONS: Record<string, string> = {
  tech: '💻',
  technology: '💻',
  tehnika: '💻',
  elektronika: '💻',
  tehnologija: '💻',
  beauty: '💄',
  lepota: '💄',
  cars: '🚗',
  car: '🚗',
  automobili: '🚗',
  travel: '✈️',
  putovanja: '✈️',
  food: '🍕',
  hrana: '🍕',
  'hrana-i-pice': '🍕',
  gaming: '🎮',
  igre: '🎮',
  fashion: '👗',
  moda: '👗',
  home: '🏠',
  kucanstvo: '🏠',
  'dom-i-basta': '🏠',
};

/** Legacy/alias slug → canonical Serbian slug used by /kategorija/{slug}. */
export const LEGACY_CATEGORY_SLUGS: Record<string, string> = {
  tech: 'tehnologija',
  technology: 'tehnologija',
  tehnika: 'tehnologija',
  elektronika: 'tehnologija',
  tehnologija: 'tehnologija',
  beauty: 'lepota',
  lepota: 'lepota',
  cars: 'automobili',
  car: 'automobili',
  automobili: 'automobili',
  travel: 'putovanja',
  putovanja: 'putovanja',
  food: 'hrana-i-pice',
  hrana: 'hrana-i-pice',
  'hrana-i-pice': 'hrana-i-pice',
  gaming: 'gaming',
  igre: 'gaming',
  fashion: 'moda',
  moda: 'moda',
  home: 'dom-i-basta',
  kucanstvo: 'dom-i-basta',
  'kućanstvo': 'dom-i-basta',
  'dom-i-basta': 'dom-i-basta',
};

const normalize = (value?: string | null) => value?.trim().toLowerCase() ?? '';

export const canonicalCategorySlug = (slug?: string | null): string => {
  const key = normalize(slug);
  return LEGACY_CATEGORY_SLUGS[key] || slug || '';
};

/** Canonical public category URL. */
export const categoryPath = (slug?: string | null): string =>
  `/kategorija/${canonicalCategorySlug(slug)}`;

export const findCategory = (category?: string | null, categories: Category[] = []) => {
  const key = normalize(category);
  if (!key) return undefined;
  return categories.find(c => normalize(c.slug) === key || normalize(c.name) === key);
};

/** Display name in Serbian, based on the categories table with a local fallback. */
export const getCategoryLabel = (category?: string | null, categories: Category[] = []): string => {
  if (!category) return '';
  return findCategory(category, categories)?.name || CATEGORY_LABELS[normalize(category)] || category;
};

/** Emoji icon from the categories table with a local fallback. */
export const getCategoryIcon = (category?: string | null, categories: Category[] = []): string => {
  return findCategory(category, categories)?.icon || CATEGORY_ICONS[normalize(category)] || '🎁';
};
