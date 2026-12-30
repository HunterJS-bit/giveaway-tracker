// https://nuxt.com/docs/api/configuration/nuxt-config
const PRODUCTION_SITE_URL = 'https://svenagradneigre.rs'

// Canonical URLs, sitemap and RSS are baked into the build output, so never
// allow a staging host (or plain HTTP on the production domain) to leak into
// them — even if a stale/misconfigured SITE_URL variable is passed by CI.
const configuredSiteUrl = (process.env.NUXT_PUBLIC_SITE_URL || PRODUCTION_SITE_URL).replace(/\/+$/, '')
const siteUrl = /sslip\.io/i.test(configuredSiteUrl) || /^http:\/\/svenagradneigre\.rs/i.test(configuredSiteUrl)
  ? PRODUCTION_SITE_URL
  : configuredSiteUrl

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  runtimeConfig: {
    // Server-only (accessible in server/ routes via useRuntimeConfig())
    apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3000',
    public: {
      // Client + Server (accessible everywhere via useRuntimeConfig().public)
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3000',
      siteUrl,
      debugErrors: process.env.NUXT_PUBLIC_DEBUG_ERRORS || 'false',
      // GTM container ID (GTM-XXXX). Keep separate from the GA4 measurement ID.
      googleTagManagerId: process.env.NUXT_PUBLIC_GTM_ID || '',
      googleAnalyticsId: process.env.NUXT_PUBLIC_GA_ID || '',
      googleSearchConsoleId: process.env.NUXT_PUBLIC_GSC_ID || '',
    }
  },
  vite: {
    optimizeDeps: {
      include: [
        'vue3-google-login',
        '@vueuse/components'
      ]
    }
  },
  app: {
    // Default transition mode keeps the previous page mounted until the next
    // page's async setup resolves, so <main> never unmounts to an empty shell.
    pageTransition: { name: 'page' },
    head: {
      htmlAttrs: {
        lang: 'sr'
      },
      title: 'Nagradne igre na jednom mestu',
      // Function template guarantees a non-empty title even if a page title is
      // temporarily undefined — never renders a bare "| Sve Nagradne Igre".
      titleTemplate: (title?: string) =>
        title && title.trim()
          ? `${title.trim()} | Sve Nagradne Igre`
          : 'Sve Nagradne Igre — aktuelne nagradne igre',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Najveća baza aktivnih nagradnih igara na Balkanu.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'sr_RS' },
        { property: 'og:site_name', content: 'Sve Nagradne Igre' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'manifest', href: '/manifest.json' },
        {
          rel: 'alternate',
          type: 'application/rss+xml',
          title: 'Sve Nagradne Igre - RSS',
          href: '/rss.xml'
        }
      ]
    }
  },
  css: ['~/assets/css/main.css'],
  modules: [
    '@nuxtjs/color-mode',
    '@nuxt/image',
    '@nuxt/fonts',
    '@nuxtjs/sitemap'
  ],
  site: {
    url: siteUrl,
    name: 'Sve Nagradne Igre'
  },
  sitemap: {
    sources: [
      '/api/__sitemap__/urls'
    ],
    // The source above decides which hubs are populated, so disable the
    // automatic page/prerender sources to keep empty hubs out of the sitemap.
    excludeAppSources: ['nuxt:pages', 'nuxt:prerender', 'nuxt:route-rules'],
    // Routes blocked in robots.txt should never be offered to crawlers here.
    exclude: [
      '/admin/**',
      '/login',
      '/forgot-password',
      '/reset-password'
    ]
  },
  fonts: {
    families: [
      { name: 'Figtree', provider: 'google' }
    ]
  },
  colorMode: {
    classSuffix: ''
  },
  routeRules: {
    // The homepage must reflect newly added giveaways immediately, so its
    // server-rendered response is not cached. The giveaway API is only used
    // for internal Nuxt routes and can stay briefly cached.
    '/': { cache: false },
    // Cache archive/category HTML briefly so intermittent API/DB hiccups don't
    // surface as 404/500 for crawlers, while still refreshing within five minutes.
    '/nagradne-igre/**': { swr: 300 },
    '/kategorija/**': { swr: 300 },
    '/nagradne-igre-sa-fiskalnim-racunima/**': { swr: 300 },
    '/besplatne-nagradne-igre/**': { swr: 300 },
    '/trgovinski-lanci/**': { swr: 300 },
    '/brendovi/**': { swr: 300 },
    // Admin-created blog posts must appear as soon as they are published.
    '/blog': { cache: false },
    '/blog/**': { cache: false },
    // Country inventory changes when admins add/edit giveaways. A stale cached
    // hub can hide a newly assigned giveaway for minutes, so render it fresh.
    '/drzava/**': { cache: false },
    // Winner posts are admin-created, so render them fresh on publication.
    '/dobitnici': { cache: false },
    '/dobitnici/**': { cache: false },
    '/arhiva-dobitnika/**': { swr: 300 },
    '/api/**': { swr: 600 }
  },
  nitro: {
    compressPublicAssets: true
  },
  experimental: {
    viewTransition: true,
    payloadExtraction: true
  },
  future: {
    compatibilityVersion: 4,
  },
})
