interface GiveawayForSchema {
  id: string
  slug?: string
  title?: string
  imageUrl?: string
  brand?: string
  prizeValue?: string | number
  currency?: string
}

interface BreadcrumbItem {
  name: string
  url?: string
}

interface FaqItem {
  question: string
  answer: string
}

interface BlogPostForSchema {
  title: string
  excerpt: string
  category: string
  dateIso: string
  /** Public post URL. Falls back to the homepage card anchor for static teasers. */
  url?: string
}

/**
 * Central place for JSON-LD output. Every call renders a single, keyed
 * <script type="application/ld+json"> with a shared @context and @graph, so
 * multiple components can contribute structured data without duplicating tags.
 */
export const useStructuredData = () => {
  const config = useRuntimeConfig()
  const siteUrl = computed(() => String(config.public.siteUrl || 'https://svenagradneigre.rs').replace(/\/+$/, ''))
  const orgName = 'Sve Nagradne Igre'

  const setJsonLd = (key: string, nodes: () => Record<string, unknown> | Array<Record<string, unknown>>) => {
    useHead(() => {
      const resolved = nodes()
      return {
        script: [{
          key,
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': Array.isArray(resolved) ? resolved : [resolved],
          }),
        }],
      }
    })
  }

  const organization = () => ({
    '@type': 'Organization',
    '@id': `${siteUrl.value}/#organization`,
    name: orgName,
    alternateName: 'SveNagradneIgre.rs',
    url: siteUrl.value,
    logo: `${siteUrl.value}/og-image.jpg`,
    description: 'Najveća baza aktivnih nagradnih igara u Srbiji, Hrvatskoj i Bosni i Hercegovini.',
  })

  const webSite = () => ({
    '@type': 'WebSite',
    '@id': `${siteUrl.value}/#website`,
    name: orgName,
    url: siteUrl.value,
    inLanguage: 'sr',
    publisher: { '@id': `${siteUrl.value}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl.value}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  })

  const breadcrumbs = (items: BreadcrumbItem[]) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: item.url.startsWith('http') ? item.url : `${siteUrl.value}${item.url}` } : {}),
    })),
  })

  const itemList = (name: string, giveaways: GiveawayForSchema[]) => ({
    '@type': 'ItemList',
    name,
    numberOfItems: giveaways.length,
    itemListElement: giveaways.map((giveaway, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteUrl.value}/nagradne-igre/${giveaway.slug || giveaway.id}`,
      ...(giveaway.title ? { name: giveaway.title } : {}),
    })),
  })

  const faqPage = (items: FaqItem[]) => ({
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  })

  const blogPostings = (posts: BlogPostForSchema[], listName = 'Najnovije sa bloga') => ({
    '@type': 'ItemList',
    name: listName,
    itemListElement: posts.map((post, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        datePublished: post.dateIso,
        articleSection: post.category,
        inLanguage: 'sr',
        mainEntityOfPage: post.url
          ? (post.url.startsWith('http') ? post.url : `${siteUrl.value}${post.url}`)
          : `${siteUrl.value}/#blog-${index}`,
        author: { '@id': `${siteUrl.value}/#organization` },
        publisher: { '@id': `${siteUrl.value}/#organization` },
      },
    })),
  })

  return {
    siteUrl,
    orgName,
    setJsonLd,
    organization,
    webSite,
    breadcrumbs,
    itemList,
    faqPage,
    blogPostings,
  }
}
