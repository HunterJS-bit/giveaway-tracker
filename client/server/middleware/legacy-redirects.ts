import { defineEventHandler, getRequestURL, sendRedirect } from 'h3'

/**
 * Permanent redirects for URLs used before the SEO slug migration:
 *
 *   /giveaways/{uuid}   -> /nagradne-igre/{slug}
 *   /giveaways          -> /nagradne-igre
 *   /category/{alias}   -> /kategorija/{canonical-slug}
 *   /page/1             -> /
 *
 * They run in Nitro (server-side) so crawlers receive a real 301 before the
 * Vue app mounts.
 */

const CATEGORY_ALIASES: Record<string, string> = {
  tech: 'tehnologija',
  technology: 'tehnologija',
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
}

interface LegacyGiveaway {
  slug?: string | null
}

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)
  const pathname = decodeURIComponent(url.pathname)
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  // Old home-page pagination. Page 2+ is represented by the real archive now,
  // but only the legacy /page/1 -> / case is unambiguous.
  if (path === '/page/1') {
    return sendRedirect(event, '/', 301)
  }

  if (path === '/giveaways') {
    return sendRedirect(event, '/nagradne-igre', 301)
  }

  if (path.startsWith('/giveaways/')) {
    const key = path.slice('/giveaways/'.length).split('/')[0]
    if (!key) return sendRedirect(event, '/nagradne-igre', 301)

    const config = useRuntimeConfig(event)
    const apiBase = String(config.apiBase || config.public.apiBase || '').replace(/\/+$/, '')

    if (apiBase) {
      try {
        const giveaway = await $fetch<LegacyGiveaway>(
          `${apiBase}/api/giveaways/${encodeURIComponent(key)}`,
        )
        if (giveaway?.slug) {
          return sendRedirect(event, `/nagradne-igre/${giveaway.slug}`, 301)
        }
      } catch {
        // Unknown/deleted giveaway: send the crawler to the archive instead of
        // preserving a dead URL.
      }
    }

    return sendRedirect(event, '/nagradne-igre', 301)
  }

  if (path.startsWith('/category/')) {
    const requested = path.slice('/category/'.length).split('/')[0].toLowerCase()
    if (!requested) return sendRedirect(event, '/nagradne-igre', 301)

    const canonical = CATEGORY_ALIASES[requested] || requested
    return sendRedirect(event, `/kategorija/${canonical}`, 301)
  }

  return
})
