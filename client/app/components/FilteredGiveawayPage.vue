<script setup lang="ts">
interface Giveaway {
  id: string;
  slug?: string;
  title: string;
  imageUrl: string;
  category: string;
  brand: string;
  brandSlug?: string | null;
  retailers?: string[];
  prizeValue: string;
  formattedPrizeValue?: string;
  currency: string;
  status: string;
  entryCount: number;
  endDate?: string | null;
  isFeatured?: boolean;
  winnerName?: string | null;
}

const props = withDefaults(defineProps<{
  page: number;
  basePath: string;
  canonicalPath: string;
  title: string;
  heading: string;
  description: string;
  eyebrow?: string;
  icon?: string;
  query?: Record<string, string | number>;
  endpoint?: string;
  pageSize?: number;
  /** Unique copy rendered above the feed (used by country hubs). */
  intro?: string[];
  /** Hubs with fewer active items than this stay out of the index. */
  minIndexableCount?: number;
  emptyTitle?: string;
  emptyText?: string;
  emptyLink?: string;
  emptyLinkLabel?: string;
  /** Customize labels when the feed is not a standard active-giveaway hub. */
  feedTitle?: string;
  countLabelSingular?: string;
  countLabelPlural?: string;
  breadcrumbParentLabel?: string;
  breadcrumbParentPath?: string;
  feedLinkPath?: string;
  feedLinkLabel?: string;
  /** Optional per-hub SEO overrides computed from live result data. */
  metaCustomizer?: (ctx: { page: number; totalCount: number; giveaways: Giveaway[] }) => {
    title?: string;
    description?: string;
  };
}>(), {
  eyebrow: 'Filter',
  icon: '🎁',
  query: () => ({}),
  endpoint: '/api/giveaways',
  pageSize: 24,
  intro: () => [],
  minIndexableCount: 1,
  emptyTitle: 'Nema rezultata za ovaj filter',
  emptyText: 'Trenutno nema nagradnih igara koje odgovaraju ovom filteru. Pogledaj sve aktivne nagradne igre.',
  emptyLink: '/nagradne-igre',
  emptyLinkLabel: 'Sve nagradne igre',
  feedTitle: 'Aktivne nagradne igre',
  countLabelSingular: 'nagradna igra',
  countLabelPlural: 'nagradnih igara',
  breadcrumbParentLabel: 'Nagradne igre',
  breadcrumbParentPath: '/nagradne-igre',
  feedLinkPath: '/nagradne-igre',
  feedLinkLabel: 'Sve nagradne igre',
  metaCustomizer: undefined,
});

const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');
const offset = computed(() => (props.page - 1) * props.pageSize);

const fetchItems = () =>
  $fetch<{ data: Giveaway[]; totalCount: number }>(
    `${config.public.apiBase}${props.endpoint}`,
    { query: { ...props.query, limit: props.pageSize, offset: offset.value } },
  );

const { data, error } = await useAsyncData(
  `filtered-${props.canonicalPath}`,
  fetchItems,
  {
    watch: [
      () => props.page,
      () => props.canonicalPath,
      () => props.endpoint,
      () => props.pageSize,
      () => JSON.stringify(props.query),
    ],
  },
);

const fetchErrorStatus = (err: unknown) => {
  const e = err as { statusCode?: number; response?: { status?: number }; status?: number } | null;
  const code = Number(e?.statusCode || e?.response?.status || e?.status || 0);
  if (code === 404) return { statusCode: 404, statusMessage: 'Stranica nije pronađena' };
  return { statusCode: code >= 500 && code < 600 ? code : 503, statusMessage: 'Privremeno nedostupno — pokušaj ponovo za koji trenutak' };
};

if (error.value) {
  throw createError(fetchErrorStatus(error.value));
}

const giveaways = computed(() => data.value?.data ?? []);
const totalCount = computed(() => data.value?.totalCount ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / props.pageSize)));
const isEmpty = computed(() => totalCount.value === 0);
const pageOutOfRange = computed(() => props.page > 1 && (isEmpty.value || props.page > totalPages.value));

if (pageOutOfRange.value) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (import.meta.client) {
  watch(error, (err) => {
    if (err) showError(createError(fetchErrorStatus(err)));
  });
  watch(pageOutOfRange, (out) => {
    if (out && !error.value) showError(createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' }));
  });
}

const customMeta = computed(() => props.metaCustomizer?.({
  page: props.page,
  totalCount: totalCount.value,
  giveaways: giveaways.value,
}) || {});

const pageTitle = computed(() =>
  customMeta.value.title || (props.page === 1 ? props.title : `${props.title} — strana ${props.page}`),
);
const seoDescription = computed(() => customMeta.value.description || props.description);
const canonicalUrl = computed(() => `${siteUrl}${props.canonicalPath}`);

useSeoMeta({
  title: pageTitle,
  ogTitle: pageTitle,
  description: seoDescription,
  ogDescription: seoDescription,
  ogUrl: canonicalUrl,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  robots: computed(() => (
    isEmpty.value || totalCount.value < props.minIndexableCount
      ? 'noindex, follow'
      : 'index, follow'
  )),
});

useHead(() => ({
  link: [
    { rel: 'canonical', href: canonicalUrl.value },
    ...(props.page > 1
      ? [{ rel: 'prev', href: props.page === 2 ? `${siteUrl}${props.basePath}` : `${siteUrl}${props.basePath}/page/${props.page - 1}` }]
      : []),
    ...(props.page < totalPages.value
      ? [{ rel: 'next', href: `${siteUrl}${props.basePath}/page/${props.page + 1}` }]
      : []),
  ],
}));

const { setJsonLd, breadcrumbs, itemList } = useStructuredData();
setJsonLd(`ld-filtered-${props.canonicalPath}`, () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: props.breadcrumbParentLabel, url: props.breadcrumbParentPath },
    { name: props.heading, url: props.canonicalPath },
    ...(props.page > 1 ? [{ name: `Strana ${props.page}`, url: props.canonicalPath }] : []),
  ]),
  itemList(props.heading, giveaways.value),
]);

const pageHref = (target: number) =>
  target === 1 ? props.basePath : `${props.basePath}/page/${target}`;
</script>

<template>
  <div class="filtered-page">
    <section class="filter-hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <NuxtLink :to="breadcrumbParentPath">{{ breadcrumbParentLabel }}</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <span class="current">{{ heading }}</span>
        </nav>

        <div class="hero-card">
          <span class="hero-icon" aria-hidden="true">{{ icon }}</span>
          <div class="hero-copy">
            <span class="eyebrow">{{ eyebrow }}</span>
            <h1>{{ heading }}</h1>
            <p>{{ description }}</p>
          </div>
          <div class="hero-count">
            <strong>{{ totalCount }}</strong>
            <span>{{ totalCount === 1 ? countLabelSingular : countLabelPlural }}</span>
          </div>
        </div>
      </div>
    </section>

    <section v-if="intro.length" class="filter-intro container">
      <p v-for="(paragraph, index) in intro" :key="index">{{ paragraph }}</p>
    </section>

    <section class="filter-feed container">
      <div class="feed-head">
        <h2 class="section-title">{{ page === 1 ? feedTitle : `Strana ${page}` }}</h2>
        <NuxtLink :to="feedLinkPath" class="btn btn-outline">{{ feedLinkLabel }}</NuxtLink>
      </div>

      <GiveawayFeed
        :giveaways="giveaways"
        :total-count="totalCount"
        :page="page"
        :total-pages="totalPages"
        :page-size="pageSize"
        :href-for="pageHref"
        :empty-icon="icon"
        :empty-title="emptyTitle"
        :empty-text="emptyText"
        :empty-link="emptyLink"
        :empty-link-label="emptyLinkLabel"
      />
    </section>

    <slot name="below" />
  </div>
</template>

<style scoped>
.filtered-page {
  padding-bottom: 80px;
}

.filter-hero {
  position: relative;
  overflow: hidden;
  padding: 34px 0 46px;
  background:
    radial-gradient(700px circle at 12% 20%, rgba(214, 65, 35, 0.1), transparent 60%),
    radial-gradient(520px circle at 88% 0%, rgba(244, 179, 42, 0.12), transparent 55%),
    var(--bg-soft);
}

.hero-glow {
  position: absolute;
  right: -120px;
  bottom: -180px;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  background: rgba(214, 65, 35, 0.08);
  pointer-events: none;
}

.breadcrumb {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 22px;
  font-size: 13px;
  color: var(--text-muted);
}

.breadcrumb a {
  font-weight: 600;
}

.breadcrumb a:hover {
  color: var(--primary);
}

.breadcrumb .current {
  font-weight: 600;
  color: var(--heading);
}

.hero-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 32px 36px;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.hero-icon {
  width: 82px;
  height: 82px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 22px;
  font-size: 38px;
  background: var(--primary-soft);
  border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--border));
}

.hero-copy {
  flex: 1;
  min-width: 0;
}

.hero-copy .eyebrow {
  margin-bottom: 8px;
}

.hero-copy h1 {
  margin-bottom: 8px;
  font-size: clamp(28px, 3.8vw, 44px);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.04em;
  color: var(--heading);
}

.hero-copy p {
  max-width: 640px;
  font-size: 15.5px;
  line-height: 1.65;
  color: var(--text-muted);
}

.hero-count {
  position: relative;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 16px 24px;
  border-radius: var(--radius-md);
  background: var(--primary-soft);
  border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--border));
}

.hero-count strong {
  font-family: var(--font-heading);
  font-size: 30px;
  font-weight: 800;
  line-height: 1;
  color: var(--primary);
}

.hero-count span {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
  text-align: center;
}

.filter-intro {
  max-width: 880px;
  padding-top: 34px;
}

.filter-intro p {
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--text-muted);
}

.filter-intro p + p {
  margin-top: 14px;
}

.filter-feed {
  padding-top: 42px;
}

.feed-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

@media (max-width: 768px) {
  .filter-hero {
    padding: 24px 0 36px;
  }

  .hero-card {
    flex-wrap: wrap;
    padding: 24px;
    gap: 16px;
  }

  .hero-icon {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    font-size: 30px;
  }

  .hero-copy {
    flex-basis: calc(100% - 80px);
  }

  .hero-count {
    width: 100%;
    flex-direction: row;
    justify-content: center;
    gap: 8px;
    padding: 12px;
  }

  .hero-count strong {
    font-size: 24px;
  }

  .feed-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }
}
</style>
