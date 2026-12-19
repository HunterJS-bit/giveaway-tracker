<script setup lang="ts">
import { brandPath } from '~/utils/brands';

interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
  giveawayCount?: number;
}

const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');
const route = useRoute();
const router = useRouter();

const q = ref(String(route.query.q || ''));

const { data, pending, refresh } = await useAsyncData(
  'brands-list',
  () => $fetch<{ data: Brand[]; totalCount: number }>(`${config.public.apiBase}/api/brands`, {
    query: { limit: 200, search: q.value || undefined },
  }),
  { watch: [q] },
);

const brands = computed(() => data.value?.data || []);
const totalCount = computed(() => data.value?.totalCount || 0);

const onSearch = () => {
  router.replace({ query: q.value ? { q: q.value } : {} });
};

watch(() => route.query.q, (value) => {
  const next = String(value || '');
  if (next !== q.value) q.value = next;
});

useSeoMeta({
  title: 'Brendovi — nagradne igre po brendu',
  ogTitle: 'Brendovi — nagradne igre po brendu',
  description: 'Pregled brendova koji organizuju nagradne igre. Pronađi brend i pogledaj sve aktivne nagradne igre na jednom mestu.',
  ogDescription: 'Pregled brendova koji organizuju nagradne igre. Pronađi brend i pogledaj sve aktivne nagradne igre na jednom mestu.',
  ogUrl: `${siteUrl}/brendovi`,
  ogType: 'website',
  twitterCard: 'summary_large_image',
});

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/brendovi` }],
});

const { setJsonLd, breadcrumbs, itemList } = useStructuredData();
setJsonLd('ld-brands', () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Brendovi', url: '/brendovi' },
  ]),
  itemList('Brendovi nagradnih igara', brands.value.map((b) => ({ id: b.id, slug: b.slug, title: b.name, imageUrl: b.logoUrl || '' } as any))),
]);
</script>

<template>
  <div class="brands-page">
    <section class="brands-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <span aria-hidden="true">/</span>
          <span class="current">Brendovi</span>
        </nav>
        <div class="hero-card">
          <span class="hero-icon" aria-hidden="true">🏷️</span>
          <div class="hero-copy">
            <span class="eyebrow">Brendovi</span>
            <h1>Brendovi i nagradne igre</h1>
            <p>Pronađi brend i pogledaj sve nagradne igre koje organizuje. Pretraži po nazivu brenda.</p>
          </div>
          <div class="hero-count">
            <strong>{{ totalCount }}</strong>
            <span>{{ totalCount === 1 ? 'brend' : 'brendova' }}</span>
          </div>
        </div>

        <form class="search-bar" @submit.prevent="onSearch">
          <label class="search-label" for="brand-search">Pretraži brendove</label>
          <div class="search-row">
            <input
              id="brand-search"
              v-model="q"
              type="search"
              class="search-input"
              placeholder="Npr. Maxi, Nivea, Samsung..."
              @input="onSearch"
            />
          </div>
        </form>
      </div>
    </section>

    <section class="brands-list container">
      <div v-if="pending" class="state">Učitavanje brendova...</div>
      <div v-else-if="brands.length === 0" class="state">
        Nema brendova za "{{ q }}". Pokušaj drugu pretragu.
      </div>
      <div v-else class="brands-grid">
        <NuxtLink
          v-for="brand in brands"
          :key="brand.id || brand.slug"
          :to="brandPath(brand.slug || brand.name)"
          class="brand-card"
        >
          <div class="brand-mark" aria-hidden="true">
            <img v-if="brand.logoUrl" :src="brand.logoUrl" :alt="''" class="brand-logo" loading="lazy" />
            <span v-else>{{ brand.name.charAt(0).toUpperCase() }}</span>
          </div>
          <div class="brand-copy">
            <h2>{{ brand.name }}</h2>
            <p>{{ brand.giveawayCount || 0 }} {{ (brand.giveawayCount || 0) === 1 ? 'aktivna nagradna igra' : 'aktivnih nagradnih igara' }}</p>
          </div>
          <svg class="brand-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.brands-page { padding-bottom: 80px; }
.brands-hero {
  padding: 34px 0 40px;
  background:
    radial-gradient(700px circle at 12% 20%, rgba(214, 65, 35, 0.1), transparent 60%),
    radial-gradient(520px circle at 88% 0%, rgba(244, 179, 42, 0.12), transparent 55%),
    var(--bg-soft);
}
.breadcrumb { display:flex; align-items:center; gap:8px; margin-bottom:22px; font-size:13px; color:var(--text-muted); }
.breadcrumb a { color:var(--text-muted); text-decoration:none; }
.breadcrumb a:hover { color:var(--primary); }
.breadcrumb .current { color:var(--heading); font-weight:600; }
.hero-card {
  display:flex; align-items:center; gap:22px; padding:28px 30px;
  background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-lg); box-shadow:var(--shadow-sm);
}
.hero-icon { width:62px; height:62px; border-radius:18px; display:grid; place-items:center; font-size:30px; background:var(--primary-soft); flex-shrink:0; }
.hero-copy { flex:1; }
.eyebrow { display:inline-block; margin-bottom:8px; font-size:11px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:var(--primary); }
.hero-copy h1 { margin-bottom:8px; font-size:clamp(28px,3.5vw,40px); font-weight:800; letter-spacing:-.04em; color:var(--heading); }
.hero-copy p { max-width:680px; line-height:1.65; color:var(--text-muted); }
.hero-count { padding:14px 18px; text-align:center; background:var(--surface-2); border:1px solid var(--border); border-radius:var(--radius-md); }
.hero-count strong { display:block; font-family:var(--font-heading); font-size:28px; font-weight:800; color:var(--primary); line-height:1; }
.hero-count span { display:block; margin-top:4px; font-size:12px; color:var(--text-muted); }
.search-bar { margin-top:18px; }
.search-label { display:block; margin-bottom:8px; font-size:13px; font-weight:700; color:var(--heading); }
.search-input {
  width:100%; max-width:520px; padding:14px 16px; font:inherit; color:var(--heading);
  background:var(--surface); border:1px solid var(--border-strong); border-radius:var(--radius-sm);
}
.search-input:focus { outline:none; border-color:var(--primary); }
.brands-list { padding-top:30px; }
.state { padding:32px; text-align:center; color:var(--text-muted); background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-md); }
.brands-grid { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:16px; }
.brand-card {
  display:flex; align-items:center; gap:14px; padding:18px; text-decoration:none;
  background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-md);
  transition:border-color .2s ease, transform .2s ease, box-shadow .2s ease;
}
.brand-card:hover { border-color:var(--primary); transform:translateY(-2px); box-shadow:var(--shadow-sm); }
.brand-mark {
  width:48px; height:48px; border-radius:14px; display:grid; place-items:center; flex-shrink:0;
  background:var(--primary-soft); color:var(--primary); font-weight:800; font-size:20px; overflow:hidden;
}
.brand-logo { width:100%; height:100%; object-fit:cover; }
.brand-copy { flex:1; min-width:0; }
.brand-copy h2 { font-size:16px; font-weight:800; color:var(--heading); margin-bottom:3px; }
.brand-copy p { font-size:13px; color:var(--text-muted); }
.brand-arrow { color:var(--text-muted); flex-shrink:0; }
@media (max-width: 980px) { .brands-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .hero-card{flex-wrap:wrap;} }
@media (max-width: 640px) { .brands-grid { grid-template-columns:1fr; } .hero-card{padding:22px;} .hero-count{width:100%;} }
</style>
