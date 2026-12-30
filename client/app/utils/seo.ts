/**
 * Deterministic Serbian date formatting. Always pinned to Europe/Belgrade so
 * SSR (often running in UTC) and browser hydration render the exact same day.
 */
const LONG_DATE_FMT = new Intl.DateTimeFormat('sr-Latn-RS', {
  timeZone: 'Europe/Belgrade',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const SHORT_DATE_FMT = new Intl.DateTimeFormat('sr-Latn-RS', {
  timeZone: 'Europe/Belgrade',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const toValidDate = (value?: string | Date | null): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatSerbianDate = (value?: string | Date | null): string => {
  const date = toValidDate(value);
  return date ? LONG_DATE_FMT.format(date) : '';
};

export const formatSerbianShortDate = (value?: string | Date | null): string => {
  const date = toValidDate(value);
  return date ? SHORT_DATE_FMT.format(date).replace(/\s+/g, '') : '';
};

/** YYYY-MM-DD calendar day in Europe/Belgrade (for <time datetime> and datetime-local). */
export const belgradeDateKey = (value?: string | Date | null): string => {
  const date = toValidDate(value);
  if (!date) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Belgrade',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
};

const isOneForm = (n: number) => n % 10 === 1 && n % 100 !== 11;
const isFewForm = (n: number) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  return mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14);
};

/** Noun phrase without the number: "aktivna nagradna igra", "aktivne nagradne igre", ... */
export const giveawayNounLabel = (count: number): string => {
  if (isOneForm(count)) return 'aktivna nagradna igra';
  if (isFewForm(count)) return 'aktivne nagradne igre';
  return 'aktivnih nagradnih igara';
};

/** e.g. "1 aktivna nagradna igra", "3 aktivne nagradne igre", "12 aktivnih nagradnih igara". */
export const activeGiveawaysCountLabel = (count: number): string =>
  `${count} ${giveawayNounLabel(count)}`;

/** Short variant when the word "nagradne igre" is already in the phrase. */
export const activeCampaignsCountLabel = (count: number): string => {
  if (isOneForm(count)) return `${count} aktivna igra`;
  if (isFewForm(count)) return `${count} aktivne igre`;
  return `${count} aktivnih igara`;
};

/** Cut text at a word boundary without leaving trailing punctuation or dangling dashes. */
export const truncateAtWord = (value: string, maxLength: number): string => {
  const clean = (value || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;

  const slice = clean.slice(0, maxLength + 1);
  const lastSpace = slice.lastIndexOf(' ');
  let cut = lastSpace > Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : clean.slice(0, maxLength);
  cut = cut.replace(/[\s,;:.!?—–\-–]+$/g, '').trim();
  // Avoid dangling Serbian conjunctions/prepositions at the end of a snippet.
  cut = cut.replace(/\s+(i|ili|sa|s|u|na|za|do|od|se|je|a|da|kao)$/i, '');
  return cut.replace(/[\s,;:.!?—–\-–]+$/g, '').trim();
};

/** Remove accidental brand-site suffixes from stored giveaway titles. */
export const stripSiteSuffix = (value?: string | null): string =>
  (value || '')
    .replace(/\s*[|｜]\s*Sve Nagradne Igre\s*$/i, '')
    .replace(/\s*[—–-]\s*Sve Nagradne Igre\s*$/i, '')
    .trim();

export const plainTextFromHtml = (html?: string | null): string => {
  if (!html) return '';
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
};
