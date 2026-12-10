// Locally bundled category placeholder images so a broken or missing giveaway
// image never depends on an external host. Files live in client/public/images/categories.
const DEFAULT_PLACEHOLDER = '/images/categories/category-default.jpg';

const CATEGORY_PLACEHOLDERS: Record<string, string> = {
  // Tehnologija
  tech: '/images/categories/category-tehnologija.jpg',
  technology: '/images/categories/category-tehnologija.jpg',
  elektronika: '/images/categories/category-tehnologija.jpg',
  tehnologija: '/images/categories/category-tehnologija.jpg',

  // Lepota
  beauty: '/images/categories/category-lepota.jpg',
  lepota: '/images/categories/category-lepota.jpg',
  ljepota: '/images/categories/category-lepota.jpg',

  // Automobili
  car: '/images/categories/category-automobili.jpg',
  cars: '/images/categories/category-automobili.jpg',
  automobili: '/images/categories/category-automobili.jpg',

  // Putovanja
  travel: '/images/categories/category-putovanja.jpg',
  putovanja: '/images/categories/category-putovanja.jpg',

  // Hrana i piće
  food: '/images/categories/category-hrana-i-pice.jpg',
  hrana: '/images/categories/category-hrana-i-pice.jpg',
  'hrana-i-pice': '/images/categories/category-hrana-i-pice.jpg',
  'hrana i piće': '/images/categories/category-hrana-i-pice.jpg',

  // Gaming
  gaming: '/images/categories/category-gaming.jpg',
  igre: '/images/categories/category-gaming.jpg',

  // Moda
  fashion: '/images/categories/category-moda.jpg',
  moda: '/images/categories/category-moda.jpg',

  // Dom i bašta
  home: '/images/categories/category-dom-i-basta.jpg',
  kucanstvo: '/images/categories/category-dom-i-basta.jpg',
  'kućanstvo': '/images/categories/category-dom-i-basta.jpg',
  'dom-i-basta': '/images/categories/category-dom-i-basta.jpg',
  'dom i bašta': '/images/categories/category-dom-i-basta.jpg',
};

/** Local category placeholder used when a giveaway image is missing/broken. */
export const getCategoryPlaceholderImage = (category?: string | null): string => {
  const key = category?.trim().toLowerCase() ?? '';
  return CATEGORY_PLACEHOLDERS[key] || DEFAULT_PLACEHOLDER;
};
