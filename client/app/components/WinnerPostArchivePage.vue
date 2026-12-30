<script setup lang="ts">
import { safeWinnerLink, winnerPostPath } from '~/utils/winnerPosts';

interface WinnerPost {
  id: string
  slug: string
  title: string
  excerpt: string
  giveawayUrl?: string | null
  announcementUrl?: string | null
  createdAt: string
  updatedAt?: string
}

const props = defineProps<{ page: number }>();

const PAGE_SIZE = 12;

if (!Number.isFinite(props.page) || props.page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');
const offset = computed(() => (props.page - 1) * PAGE_SIZE);

const { data, error } = await useAsyncData(
  `winner-posts-archive-${props.page}`,
  () => $fetch<{ data: WinnerPost[]; totalCount: number }>(`${apiBase}/api/winner-posts`, {
    query: { limit: PAGE_SIZE, offset: offset.value },
  }),
  { watch: [() => props.page] },
);

if (error.value) {
  throw createError({ statusCode: 500, statusMessage: 'Greška pri učitavanju objava dobitnika' });
}

const posts = computed(() => data.value?.data ?? []);
const totalCount = computed(() => data.value?.totalCount ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)));

if (props.page > 1 && (totalCount.value === 0 || props.page > totalPages.value)) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const basePath = '/dobitnici';
const canonicalPath = props.page === 1 ? basePath : `${basePath}/page/${props.page}`;
// titleTemplate already appends "| Sve Nagradne Igre" globally.
const pageTitle = computed(() =>
  props.page === 1
    ? 'Dobitnici nagradnih igara'
    : `Dobitnici nagradnih igara — strana ${props.page}`,
);
const canonicalUrl = computed(() => `${siteUrl}${canonicalPath}`);

useSeoMeta({
  title: pageTitle,
  ogTitle: pageTitle,
  description: 'Objave dobitnika nagradnih igara: imena pobednika, nagrade i detalji objavljenih rezultata.',
  ogDescription: 'Objave dobitnika nagradnih igara: imena pobednika, nagrade i detalji objavljenih rezultata.',
  ogUrl: canonicalUrl,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  robots: computed(() => totalCount.value > 0 ? 'index, follow' : 'noindex, follow'),
});

useHead(() => ({
  link: [
    { rel: 'canonical', href: canonicalUrl.value },
    ...(props.page > 1
      ? [{ rel: 'prev', href: `${siteUrl}${props.page === 2 ? basePath : `${basePath}/page/${props.page - 1}`}` }]
      : []),
    ...(props.page < totalPages.value
      ? [{ rel: 'next', href: `${siteUrl}${basePath}/page/${props.page + 1}` }]
      : []),
  ],
}));

const { setJsonLd, breadcrumbs, blogPostings } = useStructuredData();
setJsonLd(`ld-winner-posts-${props.page}`, () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Dobitnici', url: basePath },
    ...(props.page > 1 ? [{ name: `Strana ${props.page}`, url: canonicalPath }] : []),
  ]),
  blogPostings(posts.value.map(post => ({
    title: post.title,
    excerpt: post.excerpt,
    category: 'Dobitnici',
    dateIso: post.createdAt,
    url: winnerPostPath(post.slug),
  })), 'Objave dobitnika'),
]);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(value));

const pageHref = (target: number) =>
  target === 1 ? basePath : `${basePath}/page/${target}`;
</script>

<template>
  <div class="winners-archive">
    <section class="winners-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <span aria-hidden="true">/</span>
          <span class="current">Dobitnici</span>
        </nav>
        <span class="eyebrow">🏆 Dobitnici</span>
        <h1>Dobitnici nagradnih igara</h1>
        <p>
          Predstavljamo pobednike i objavljene rezultate nagradnih igara.
          Starije nagradne igre sa upisanim dobitnicima ostaju dostupne u
          <NuxtLink to="/arhiva-dobitnika">arhivi dobitnika</NuxtLink>.
        </p>
      </div>
    </section>

    <section class="winners-list container">
      <div v-if="posts.length" class="post-grid">
        <article v-for="post in posts" :key="post.id" class="post-card">
          <div class="winner-badge">
            <span aria-hidden="true">🏆</span>
            <span>Objava dobitnika</span>
          </div>

          <div class="post-meta">
            <time :datetime="post.createdAt">{{ formatDate(post.createdAt) }}</time>
          </div>

          <h2 class="post-title">
            <NuxtLink :to="winnerPostPath(post.slug)">{{ post.title }}</NuxtLink>
          </h2>
          <p class="post-excerpt">{{ post.excerpt }}</p>

          <div class="post-links">
            <NuxtLink :to="winnerPostPath(post.slug)" class="read-more">
              Pročitaj objavu
              <span aria-hidden="true">→</span>
            </NuxtLink>
            <a
              v-if="safeWinnerLink(post.giveawayUrl)"
              :href="safeWinnerLink(post.giveawayUrl)"
              target="_blank"
              rel="noopener noreferrer"
              class="giveaway-link"
            >
              Nagradna igra ↗
            </a>
            <a
              v-if="safeWinnerLink(post.announcementUrl)"
              :href="safeWinnerLink(post.announcementUrl)"
              target="_blank"
              rel="noopener noreferrer"
              class="giveaway-link"
            >
              Originalna objava ↗
            </a>
          </div>
        </article>
      </div>

      <div v-else class="empty-state">
        <h2>Još nema objavljenih dobitnika</h2>
        <p>
          Pobednike objavljujemo čim se završi izvlačenje.
          Do tada pogledajte <NuxtLink to="/arhiva-dobitnika">arhivu dobitnika</NuxtLink>
          ili <NuxtLink to="/nagradne-igre">aktivne nagradne igre</NuxtLink>.
        </p>
      </div>

      <nav v-if="totalPages > 1" class="pagination" aria-label="Stranice dobitnika">
        <NuxtLink v-if="page > 1" :to="pageHref(page - 1)" class="btn btn-outline">Prethodna</NuxtLink>
        <span class="page-info">Strana {{ page }} od {{ totalPages }}</span>
        <NuxtLink v-if="page < totalPages" :to="pageHref(page + 1)" class="btn btn-outline">Sledeća</NuxtLink>
      </nav>
    </section>
  </div>
</template>

<style scoped>
.winners-hero {
  padding: 64px 0 48px;
  background: linear-gradient(135deg, rgba(244, 179, 42, 0.14), rgba(214, 65, 35, 0.06) 65%, transparent);
  border-bottom: 1px solid var(--border);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
  font-size: 13px;
  color: var(--text-muted);
}

.breadcrumb a {
  color: inherit;
  text-decoration: none;
}

.breadcrumb a:hover {
  color: var(--primary);
}

.eyebrow {
  display: inline-block;
  margin-bottom: 12px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--primary);
}

.winners-hero h1 {
  margin: 0 0 12px;
  font-size: clamp(32px, 5vw, 48px);
  line-height: 1.15;
  color: var(--heading);
}

.winners-hero p {
  max-width: 680px;
  margin: 0;
  font-size: 16px;
  line-height: 1.75;
  color: var(--text-muted);
}

.winners-hero p a {
  color: var(--primary);
  font-weight: 600;
  text-decoration: underline;
}

.winners-list {
  padding-top: 48px;
  padding-bottom: 80px;
}

.post-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.post-card {
  display: flex;
  flex-direction: column;
  padding: 26px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg, 16px);
  box-shadow: var(--shadow-xs);
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}

.post-card:hover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--primary) 35%, var(--border));
  box-shadow: var(--shadow-md);
}

.winner-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  align-self: flex-start;
  margin-bottom: 14px;
  padding: 6px 12px;
  border-radius: var(--radius-pill, 999px);
  background: var(--accent-soft, #fff6e2);
  color: var(--heading);
  font-size: 12.5px;
  font-weight: 600;
}

.post-meta {
  margin-bottom: 12px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.post-title {
  margin: 0 0 12px;
  font-size: 20px;
  line-height: 1.35;
  color: var(--heading);
}

.post-title a {
  color: inherit;
  text-decoration: none;
}

.post-title a:hover {
  color: var(--primary);
}

.post-excerpt {
  margin: 0 0 22px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin-top: auto;
}

.read-more,
.giveaway-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--primary);
  text-decoration: none;
}

.giveaway-link {
  color: var(--text-muted);
  font-weight: 600;
}

.giveaway-link:hover {
  color: var(--primary);
}

.empty-state {
  padding: 60px 24px;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg, 16px);
}

.empty-state h2 {
  margin: 0 0 8px;
  color: var(--heading);
}

.empty-state p {
  margin: 0;
  color: var(--text-muted);
}

.empty-state a {
  color: var(--primary);
  font-weight: 600;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  margin-top: 42px;
}

.page-info {
  font-size: 14px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .post-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .winners-hero {
    padding: 42px 0 34px;
  }

  .post-grid {
    grid-template-columns: 1fr;
  }
}
</style>
