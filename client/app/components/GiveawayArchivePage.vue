<script setup lang="ts">
interface Giveaway {
  id: string;
  slug?: string;
  title: string;
  imageUrl: string;
  category: string;
  brand: string;
  prizeValue: string;
  formattedPrizeValue?: string;
  currency: string;
  status: string;
  entryCount: number;
  endDate?: string | null;
  isFeatured?: boolean;
  winnerName?: string | null;
}

const props = defineProps<{ page: number }>();

const PAGE_SIZE = 12;
const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');

const fetchPage = (targetPage: number) =>
  $fetch<{ data: Giveaway[]; totalCount: number }>(
    `${config.public.apiBase}/api/giveaways`,
    {
      query: {
        limit: PAGE_SIZE,
        offset: (targetPage - 1) * PAGE_SIZE,
      },
    },
  );

const { data, error } = await useAsyncData(
  `archive-giveaways-${props.page}`,
  () => fetchPage(props.page),
  { watch: [() => props.page] },
);

if (error.value) {
  throw createError({
    statusCode: 500,
    statusMessage: 'Greška pri učitavanju nagradnih igara',
  });
}

const giveaways = computed(() => data.value?.data ?? []);
const totalCount = computed(() => data.value?.totalCount ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)));

if (props.page > 1 && (totalCount.value === 0 || props.page > totalPages.value)) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const canonicalPath = computed(() =>
  props.page === 1 ? '/nagradne-igre' : `/nagradne-igre/page/${props.page}`,
);
const canonicalUrl = computed(() => `${siteUrl}${canonicalPath.value}`);

const title = computed(() =>
  props.page === 1
    ? 'Sve nagradne igre — arhiva aktivnih nagradnih igara'
    : `Sve nagradne igre — strana ${props.page}`,
);
const description = computed(() =>
  props.page === 1
    ? 'Kompletna arhiva aktuelnih nagradnih igara u Srbiji, Hrvatskoj i BiH. Filtriraj po kategoriji, platformi, trgovinskom lancu ili načinu učešća.'
    : `Strana ${props.page} arhive aktivnih nagradnih igara. Pronađi nove nagradne igre i učestvuj pre isteka roka.`,
);

useSeoMeta({
  title,
  ogTitle: title,
  description,
  ogDescription: description,
  ogUrl: canonicalUrl,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  // Keep an empty archive out of the index instead of publishing a blank hub.
  robots: computed(() => (totalCount.value === 0 ? 'noindex, follow' : 'index, follow')),
});

useHead(() => ({
  link: [
    { rel: 'canonical', href: canonicalUrl.value },
    ...(props.page > 1
      ? [{ rel: 'prev', href: props.page === 2 ? `${siteUrl}/nagradne-igre` : `${siteUrl}/nagradne-igre/page/${props.page - 1}` }]
      : []),
    ...(props.page < totalPages.value
      ? [{ rel: 'next', href: `${siteUrl}/nagradne-igre/page/${props.page + 1}` }]
      : []),
  ],
}));

const { setJsonLd, breadcrumbs, itemList } = useStructuredData();
setJsonLd('ld-archive', () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Nagradne igre', url: '/nagradne-igre' },
    ...(props.page > 1 ? [{ name: `Strana ${props.page}`, url: canonicalPath.value }] : []),
  ]),
  itemList('Sve aktivne nagradne igre', giveaways.value),
]);

const pageHref = (target: number) =>
  target === 1 ? '/nagradne-igre' : `/nagradne-igre/page/${target}`;

const filterLinks = [
  { to: '/nagradne-igre-sa-fiskalnim-racunima', label: 'Sa fiskalnim računima' },
  { to: '/besplatne-nagradne-igre', label: 'Besplatne nagradne igre' },
  { to: '/nagradne-igre/instagram', label: 'Instagram' },
  { to: '/nagradne-igre/facebook', label: 'Facebook' },
  { to: '/trgovinski-lanci/lidl', label: 'Lidl' },
  { to: '/dobitnici', label: 'Dobitnici' },
];
</script>

<template>
  <div class="archive-page">
    <section class="archive-hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <NuxtLink v-if="page > 1" to="/nagradne-igre">Nagradne igre</NuxtLink>
          <span v-if="page > 1" aria-hidden="true">/</span>
          <span class="current">{{ page > 1 ? `Strana ${page}` : 'Sve nagradne igre' }}</span>
        </nav>

        <span class="eyebrow">Arhiva</span>
        <h1 class="hero-title">Sve nagradne igre na jednom mestu</h1>
        <p class="hero-subtitle">
          Pregledaj sve aktivne nagradne igre, sortirane po datumu objave. Koristi filtere ispod
          da pronađeš igre po kategoriji, platformi, trgovinskom lancu ili načinu učešća.
        </p>

        <div class="hero-stats">
          <div class="hero-stat">
            <strong>{{ totalCount }}</strong>
            <span>aktivnih nagradnih igara</span>
          </div>
          <span class="stat-divider" aria-hidden="true"></span>
          <div class="hero-stat">
            <strong>{{ page }} / {{ totalPages }}</strong>
            <span>strana arhive</span>
          </div>
        </div>
      </div>
    </section>

    <section class="archive-feed container">
      <nav class="filter-links" aria-label="Popularni filteri">
        <NuxtLink v-for="link in filterLinks" :key="link.to" :to="link.to" class="filter-chip">
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="feed-head">
        <div>
          <h2 class="section-title">{{ page === 1 ? 'Aktuelne nagradne igre' : `Strana ${page}` }}</h2>
          <p class="section-subtitle">Sve igre su proverene i aktivne u trenutku prikaza.</p>
        </div>
        <div v-if="totalCount" class="feed-count">
          <strong>{{ totalCount }}</strong>
          <span>ukupno</span>
        </div>
      </div>

      <GiveawayFeed
        :giveaways="giveaways"
        :total-count="totalCount"
        :page="page"
        :total-pages="totalPages"
        :page-size="PAGE_SIZE"
        :href-for="pageHref"
        empty-icon="🗓️"
        empty-title="Još nema aktivnih nagradnih igara"
        empty-text="Nove nagradne igre objavljujemo svakog dana. Pogledaj kategorije ili predloži igru koju želiš da vidimo."
        empty-link="/"
        empty-link-label="Nazad na početnu"
      />
    </section>
  </div>
</template>

<style scoped>
.archive-page {
  padding-bottom: 80px;
}

.archive-hero {
  position: relative;
  overflow: hidden;
  padding: 44px 0 58px;
  background:
    radial-gradient(800px circle at 10% 20%, rgba(214, 65, 35, 0.11), transparent 62%),
    radial-gradient(620px circle at 90% 0%, rgba(244, 179, 42, 0.13), transparent 58%),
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

.eyebrow {
  position: relative;
}

.hero-title {
  position: relative;
  max-width: 820px;
  margin: 10px 0 14px;
  font-size: clamp(34px, 5vw, 58px);
  font-weight: 800;
  line-height: 1.06;
  letter-spacing: -0.045em;
  color: var(--heading);
}

.hero-subtitle {
  position: relative;
  max-width: 720px;
  font-size: 16.5px;
  line-height: 1.7;
  color: var(--text-muted);
}

.hero-stats {
  position: relative;
  display: flex;
  align-items: center;
  gap: 26px;
  margin-top: 30px;
}

.hero-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.hero-stat strong {
  font-family: var(--font-heading);
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--heading);
}

.hero-stat span {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.stat-divider {
  width: 1px;
  height: 34px;
  background: var(--border);
}

.archive-feed {
  padding-top: 40px;
}

.filter-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 36px;
}

.filter-chip {
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--body);
  font-size: 12.5px;
  font-weight: 600;
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
}

.filter-chip:hover {
  border-color: var(--primary);
  background: var(--primary-softer);
  color: var(--primary);
}

.feed-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
}

.section-subtitle {
  margin-top: 6px;
  color: var(--text-muted);
  font-size: 14.5px;
}

.feed-count {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 10px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
  flex-shrink: 0;
}

.feed-count strong {
  font-family: var(--font-heading);
  font-size: 16px;
  font-weight: 800;
  color: var(--primary);
}

.feed-count span {
  font-size: 12.5px;
  color: var(--text-muted);
}

@media (max-width: 768px) {
  .archive-hero {
    padding: 28px 0 42px;
  }

  .feed-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
}
</style>
