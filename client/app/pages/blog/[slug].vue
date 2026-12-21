<script setup lang="ts">
interface BlogPost {
  id: string
  slug: string
  title: string
  body: string
  excerpt: string
  createdAt: string
  updatedAt?: string
}

const route = useRoute();
const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');
const { sanitizeHtml } = useSanitize();

const routeKey = String(route.params.slug || '');
const { data: post, error } = await useAsyncData(
  `blog-post-${routeKey}`,
  () => $fetch<BlogPost>(`${apiBase}/api/blog-posts/${encodeURIComponent(routeKey)}`),
);

if (error.value || !post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Objava nije pronađena' });
}

const canonicalPath = computed(() => `/blog/${post.value!.slug}`);
if (routeKey !== post.value.slug) {
  await navigateTo(canonicalPath.value, { redirectCode: 301, external: false });
}

const canonicalUrl = computed(() => `${siteUrl}${canonicalPath.value}`);
const plainText = computed(() => post.value!.body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
const wordCount = computed(() => plainText.value.split(/\s+/).filter(Boolean).length);
const readTime = computed(() => Math.max(1, Math.ceil(wordCount.value / 200)));
const description = computed(() => post.value!.excerpt || plainText.value.slice(0, 160));
const formattedDate = computed(() =>
  new Intl.DateTimeFormat('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(post.value!.createdAt)),
);
const safeBody = computed(() => sanitizeHtml(post.value!.body));

useSeoMeta({
  title: () => `${post.value!.title} | Sve Nagradne Igre`,
  ogTitle: () => post.value!.title,
  description,
  ogDescription: description,
  ogUrl: canonicalUrl,
  ogType: 'article',
  twitterCard: 'summary_large_image',
  articlePublishedTime: () => post.value!.createdAt,
  articleModifiedTime: () => post.value!.updatedAt || post.value!.createdAt,
});

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
}));

const { setJsonLd, breadcrumbs } = useStructuredData();
setJsonLd('ld-blog-post', () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Blog', url: '/blog' },
    { name: post.value!.title, url: canonicalPath.value },
  ]),
  {
    '@type': 'BlogPosting',
    headline: post.value!.title,
    description: description.value,
    datePublished: post.value!.createdAt,
    dateModified: post.value!.updatedAt || post.value!.createdAt,
    articleSection: 'Blog',
    inLanguage: 'sr',
    mainEntityOfPage: canonicalUrl.value,
    author: { '@type': 'Organization', name: 'Sve Nagradne Igre' },
    publisher: { '@type': 'Organization', name: 'Sve Nagradne Igre' },
  },
]);
</script>

<template>
  <article class="blog-post-page">
    <header class="post-header">
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <span aria-hidden="true">/</span>
          <NuxtLink to="/blog">Blog</NuxtLink>
          <span aria-hidden="true">/</span>
          <span class="current">{{ post.title }}</span>
        </nav>

        <span class="eyebrow">Blog</span>
        <h1>{{ post.title }}</h1>
        <div class="post-meta">
          <time :datetime="post.createdAt">{{ formattedDate }}</time>
          <span aria-hidden="true">•</span>
          <span>{{ readTime }} min čitanja</span>
        </div>
      </div>
    </header>

    <div class="container post-layout">
      <div class="post-content" v-html="safeBody" />

      <aside class="post-aside">
        <h2>Još zanimljivog</h2>
        <p>Redovno objavljujemo savete i vodiče za sigurno učešće u nagradnim igrama.</p>
        <NuxtLink to="/blog" class="btn btn-outline">Sve objave</NuxtLink>
      </aside>
    </div>
  </article>
</template>

<style scoped>
.post-header {
  padding: 58px 0 42px;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.08), transparent 65%);
  border-bottom: 1px solid var(--border);
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 26px;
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

.current {
  color: var(--heading);
  font-weight: 600;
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

.post-header h1 {
  max-width: 860px;
  margin: 0 0 18px;
  font-size: clamp(30px, 5vw, 46px);
  line-height: 1.18;
  color: var(--heading);
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.post-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 48px;
  padding-top: 44px;
  padding-bottom: 80px;
}

.post-content {
  max-width: 760px;
  font-size: 16px;
  line-height: 1.85;
  color: var(--text);
}

.post-content :deep(h2),
.post-content :deep(h3) {
  margin: 36px 0 14px;
  line-height: 1.3;
  color: var(--heading);
}

.post-content :deep(h2) {
  font-size: 26px;
}

.post-content :deep(h3) {
  font-size: 21px;
}

.post-content :deep(p),
.post-content :deep(ul),
.post-content :deep(ol),
.post-content :deep(blockquote) {
  margin: 0 0 20px;
}

.post-content :deep(a) {
  color: var(--primary);
  text-decoration: underline;
}

.post-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 12px;
}

.post-content :deep(table) {
  width: 100%;
  margin: 0 0 24px;
  border-collapse: collapse;
}

.post-content :deep(th),
.post-content :deep(td) {
  padding: 10px 12px;
  border: 1px solid var(--border);
  text-align: left;
}

.post-aside {
  align-self: start;
  position: sticky;
  top: calc(var(--header-height, 72px) + 24px);
  padding: 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg, 16px);
}

.post-aside h2 {
  margin: 0 0 10px;
  font-size: 17px;
  color: var(--heading);
}

.post-aside p {
  margin: 0 0 18px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .post-layout {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .post-aside {
    position: static;
  }
}
</style>
