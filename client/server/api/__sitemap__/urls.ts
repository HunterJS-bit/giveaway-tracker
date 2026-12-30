import type { SitemapUrlInput } from '#sitemap/types'
import { ENTRY_METHOD_HUBS, PRIZE_HUBS, getRetailerHub } from '../../../app/utils/hubs'

interface Giveaway {
  id: string
  slug?: string
  createdAt?: string
  updatedAt?: string
  platform?: string | null
  country?: string | null
  requiresReceipt?: boolean | null
  isFree?: boolean | null
  retailers?: string[] | null
}

interface Category {
  slug: string
  giveawayCount?: number
}

interface Brand {
  id?: string
  slug: string
  name: string
  giveawayCount?: number
}

interface BlogPost {
  id: string
  slug: string
  createdAt?: string
  updatedAt?: string
}

interface WinnerPost {
  id: string
  slug: string
  createdAt?: string
  updatedAt?: string
}

interface Reward {
  slug: string
  name: string
  giveawayCount?: number
}

// Keep each API request bounded; the loop below walks all pages so large feeds
// are still represented in the sitemap.
const PAGE_SIZE = 100
const MAX_PAGES = 1000
const ARCHIVE_PAGE_SIZE = 12
const WINNER_POST_PAGE_SIZE = 12
// GiveawayArchivePage and FilteredGiveawayPage both render 24 items per page.
const FILTER_PAGE_SIZE = 24

// The first value is the public URL slug; the second is the value stored in
// the database. Keep them separate: the database uses display names such as
// "Instagram" while the URL slug is lowercase.
const PLATFORMS = [
  { slug: 'instagram', platform: 'Instagram' },
  { slug: 'facebook', platform: 'Facebook' },
  { slug: 'tiktok', platform: 'TikTok' },
  { slug: 'website', platform: 'Website' },
]
// Country hubs are indexable only when they clear the same inventory threshold
// the page applies to its robots meta (FilteredGiveawayPage min-indexable-count).
const COUNTRIES = [
  { slug: 'srbija', code: 'RS' },
  { slug: 'bosna-i-hercegovina', code: 'BA' },
  { slug: 'crna-gora', code: 'ME' },
  { slug: 'hrvatska', code: 'HR' },
]
const COUNTRY_MIN_INDEXABLE = 4

const toLastmod = (value?: string): string | undefined => {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

const matchesQuery = (
  giveaway: Giveaway,
  query: Record<string, string | number> = {},
): boolean => {
  if (query.category && giveaway.category !== query.category) return false
  if (query.platform && giveaway.platform !== query.platform) return false
  if (query.country && giveaway.country !== query.country) return false
  if (query.receipts && !giveaway.requiresReceipt) return false
  if (query.free && !giveaway.isFree) return false
  if (query.retailer && !(giveaway.retailers || []).includes(String(query.retailer))) return false
  return true
}

const fetchAllGiveaways = async (apiBase: string): Promise<Giveaway[]> => {
  const all: Giveaway[] = []

  for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
    const response = await $fetch<{ data?: Giveaway[]; totalCount?: number }>(
      `${apiBase}/api/giveaways`,
      {
        query: {
          limit: PAGE_SIZE,
          offset: pageIndex * PAGE_SIZE,
        },
      },
    )

    const batch = Array.isArray(response?.data) ? response.data : []
    all.push(...batch)

    if (batch.length < PAGE_SIZE) break
    if (response?.totalCount && all.length >= response.totalCount) break
  }

  return all
}

const fetchAllWinnerPosts = async (apiBase: string): Promise<WinnerPost[]> => {
  const all: WinnerPost[] = []

  for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
    const response = await $fetch<{ data?: WinnerPost[]; totalCount?: number }>(
      `${apiBase}/api/winner-posts`,
      {
        query: {
          limit: PAGE_SIZE,
          offset: pageIndex * PAGE_SIZE,
        },
      },
    )

    const batch = Array.isArray(response?.data) ? response.data : []
    all.push(...batch)

    if (batch.length < PAGE_SIZE) break
    if (response?.totalCount && all.length >= response.totalCount) break
  }

  return all
}

export default defineSitemapEventHandler(async () => {
  const config = useRuntimeConfig()
  const apiBase = config.apiBase || config.public.apiBase || 'http://localhost:3000'

  const countWinners = () =>
    $fetch<{ totalCount?: number }>(`${apiBase}/api/giveaways/winners`, {
      query: { limit: 1 },
    })
      .then(response => response?.totalCount ?? 0)
      .catch(() => 0)

  try {
    const [giveaways, categories, brands, blogPosts, winnerPosts, winnerCount, rewards] = await Promise.all([
      fetchAllGiveaways(apiBase),
      $fetch<Category[]>(`${apiBase}/api/categories`),
      $fetch<{ data?: Brand[] }>(`${apiBase}/api/brands`, {
        query: { limit: 200 },
      }).catch(() => ({ data: [] as Brand[] })),
      $fetch<{ data?: BlogPost[] }>(`${apiBase}/api/blog-posts`, {
        query: { limit: 200 },
      }).catch(() => ({ data: [] as BlogPost[] })),
      fetchAllWinnerPosts(apiBase),
      countWinners(),
      $fetch<{ data?: Reward[] }>(`${apiBase}/api/rewards`, {
        query: { limit: 200 },
      }).catch(() => ({ data: [] as Reward[] })),
    ])

    // /api/giveaways only returns active giveaways, which is exactly the set
    // the archive and every filter hub display. Deriving the counts locally
    // keeps sitemap generation to a handful of API calls instead of one extra
    // request per hub (which also keeps us clear of the backend rate limiter).
    const archiveCount = giveaways.length
    const platformCounts = PLATFORMS.map(({ platform }) =>
      giveaways.filter(giveaway => giveaway.platform === platform).length,
    )
    // Derive retailer hubs from the live inventory so a new retailer tag in an
    // admin-entered giveaway gets its own page and sitemap entry automatically.
    const retailerCounts = Array.from(new Set(giveaways.flatMap(giveaway => giveaway.retailers || [])))
      .map(retailer => ({ slug: retailer, count: giveaways.filter(giveaway => (giveaway.retailers || []).includes(retailer)).length }))
      .filter(({ slug, count }) => Boolean(getRetailerHub(slug)) && count >= (getRetailerHub(slug)?.minIndexableCount || 1))
      .sort((a, b) => a.slug.localeCompare(b.slug))
    const countryCounts = COUNTRIES.map(({ code }) =>
      giveaways.filter(giveaway => giveaway.country === code).length,
    )

    const urls: SitemapUrlInput[] = [
      { loc: '/', changefreq: 'daily', priority: 1 },
      { loc: '/nagradne-igre', changefreq: 'daily', priority: 0.9 },
      { loc: '/brendovi', changefreq: 'weekly', priority: 0.7 },
      { loc: '/blog', changefreq: 'weekly', priority: 0.7 },
      { loc: '/expired', changefreq: 'daily', priority: 0.6 },
      { loc: '/submit', changefreq: 'monthly', priority: 0.5 },
      { loc: '/about', changefreq: 'monthly', priority: 0.4 },
      { loc: '/contact', changefreq: 'monthly', priority: 0.4 },
      { loc: '/terms', changefreq: 'yearly', priority: 0.3 },
      { loc: '/privacy', changefreq: 'yearly', priority: 0.3 },
      { loc: '/cookie-policy', changefreq: 'yearly', priority: 0.3 },
    ]

    // Only add a hub (and its indexable pagination) when it actually has
    // inventory, so Google is never offered empty result pages.
    const addHub = (
      basePath: string,
      count: number,
      changefreq: SitemapUrlInput['changefreq'],
      priority: number,
    ) => {
      if (count <= 0) return
      urls.push({ loc: basePath, changefreq, priority })
      const pages = Math.ceil(count / FILTER_PAGE_SIZE)
      for (let page = 2; page <= pages; page += 1) {
        urls.push({ loc: `${basePath}/page/${page}`, changefreq, priority })
      }
    }

    // Real archive pagination is indexable, so expose every page.
    const archivePages = Math.max(1, Math.ceil(archiveCount / ARCHIVE_PAGE_SIZE))
    for (let page = 2; page <= archivePages; page += 1) {
      urls.push({
        loc: `/nagradne-igre/page/${page}`,
        changefreq: 'daily',
        priority: 0.6,
      })
    }

    for (const giveaway of giveaways) {
      const key = giveaway?.slug || giveaway?.id
      if (!key) continue
      urls.push({
        loc: `/nagradne-igre/${key}`,
        lastmod: toLastmod(giveaway.updatedAt || giveaway.createdAt),
        changefreq: 'weekly',
        priority: 0.8,
      })
    }

    // Published blog posts have their own indexable detail pages. The public
    // API already excludes drafts, so every returned post belongs here.
    for (const post of blogPosts?.data || []) {
      if (!post?.slug) continue
      urls.push({
        loc: `/blog/${post.slug}`,
        lastmod: toLastmod(post.updatedAt || post.createdAt),
        changefreq: 'monthly',
        priority: 0.6,
      })
    }

    // Admin-created winner posts power /dobitnici. The public API excludes
    // drafts, so expose the hub, its real pagination and each detail page.
    if (winnerPosts.length > 0) {
      urls.push({ loc: '/dobitnici', changefreq: 'weekly', priority: 0.7 })
      const winnerPostPages = Math.ceil(winnerPosts.length / WINNER_POST_PAGE_SIZE)
      for (let page = 2; page <= winnerPostPages; page += 1) {
        urls.push({ loc: `/dobitnici/page/${page}`, changefreq: 'weekly', priority: 0.6 })
      }
      for (const post of winnerPosts) {
        if (!post?.slug) continue
        urls.push({
          loc: `/dobitnici/${post.slug}`,
          lastmod: toLastmod(post.updatedAt || post.createdAt),
          changefreq: 'monthly',
          priority: 0.6,
        })
      }
    }

    if (Array.isArray(categories)) {
      for (const category of categories) {
        if (!category?.slug) continue
        // Empty category pages are still useful navigation, but hubs without
        // inventory (or below their own thin-content threshold) should not be
        // offered to crawlers.
        const minIndexable = PRIZE_HUBS[category.slug]?.minIndexableCount || 1
        if ((category.giveawayCount ?? 0) < minIndexable) continue
        urls.push({
          loc: `/kategorija/${category.slug}`,
          changefreq: 'weekly',
          priority: PRIZE_HUBS[category.slug] ? 0.8 : 0.7,
        })
      }
    }

    for (const hub of Object.values(ENTRY_METHOD_HUBS)) {
      const count = giveaways.filter(giveaway => matchesQuery(giveaway, hub.query)).length
      if (count < (hub.minIndexableCount || 1)) continue
      addHub(hub.path || `/${hub.slug}`, count, 'daily', 0.7)
    }
    // The legacy giveaway-based winners feed now lives at /arhiva-dobitnika.
    if (winnerCount > 0) {
      addHub('/arhiva-dobitnika', winnerCount, 'weekly', 0.6)
    }

    PLATFORMS.forEach(({ slug, platform }, index) => {
      addHub(`/nagradne-igre/${slug}`, platformCounts[index] ?? 0, 'daily', 0.6)
    })

    retailerCounts.forEach(({ slug, count }) => {
      addHub(`/trgovinski-lanci/${slug}`, count, 'daily', 0.6)
    })

    // Brand pages mirror real inventory; skip empty brand rows so crawlers are
    // never sent to a thin/empty landing page.
    for (const brand of brands?.data || []) {
      if (!brand?.slug || (brand.giveawayCount || 0) < 1) continue
      urls.push({
        loc: `/brendovi/${brand.slug}`,
        changefreq: 'weekly',
        priority: 0.6,
      })
    }

    // Reward hubs are backed by real reward tags attached to active giveaways.
    for (const reward of rewards?.data || []) {
      if (!reward?.slug || (reward.giveawayCount || 0) < 1) continue
      addHub(`/nagrade/${reward.slug}`, reward.giveawayCount || 0, 'weekly', 0.6)
    }

    COUNTRIES.forEach(({ slug }, index) => {
      const count = countryCounts[index] ?? 0
      if (count < COUNTRY_MIN_INDEXABLE) return
      addHub(`/drzava/${slug}`, count, 'daily', 0.7)
    })

    return urls
  } catch (error) {
    console.error('Error generating sitemap URLs', error)
    // Keep the module source alive even if the API is briefly unavailable.
    return [
      { loc: '/', changefreq: 'daily', priority: 1 },
      { loc: '/nagradne-igre', changefreq: 'daily', priority: 0.9 },
      { loc: '/expired', changefreq: 'daily', priority: 0.6 },
    ]
  }
})
