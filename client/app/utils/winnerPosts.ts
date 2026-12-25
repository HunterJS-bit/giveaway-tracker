export const winnerPostPath = (slug: string): string => `/dobitnici/${slug}`;

/** Only allow http(s) URLs or root-relative internal paths for links. */
export const safeWinnerLink = (value?: string | null): string => {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^\/(?!\/)/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
};
