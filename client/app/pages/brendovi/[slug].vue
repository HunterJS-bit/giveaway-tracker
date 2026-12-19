<script setup lang="ts">
import { brandPath } from '~/utils/brands';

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
  retailers?: string[];
}

interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
}

const route = useRoute();
const slug = String(route.params.slug || '');
const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');

const { data, error } = await useAsyncData(`brand-${slug}`, () =>
  $fetch<{ brand: Brand; giveaways: Giveaway[]; expiredGiveaways: Giveaway[]; totalCount: number }>(
    `${config.public.apiBase}/api/brands/${encodeURIComponent(slug)}`,
  ),
);

if (error.value || !data.value?.brand) {
  throw createError({ statusCode: 404, statusMessage: 'Brend nije pronađen' });
}

const brand = computed(() => data.value!.brand);
const giveaways = computed(() => data.value?.giveaways || []);
const expired = computed(() => data.value?.expiredGiveaways || []);
const totalCount = computed(() => data.value?.totalCount || giveaways.value.length);
const canonical = computed(() => `${siteUrl}${brandPath(brand.value.slug || slug)}`);

useSeoMeta({
  title: () => `${brand.value.name} nagradne igre — aktuelne kampanje`,
  ogTitle: () => `${brand.value.name} nagradne igre — aktuelne kampanje`,
  description: () => `Aktuelne nagradne igre brenda ${brand.value.name}. Pregled kampanja, rokova i uslova učešća na jednom mestu.`.slice(0, 160),
  ogDescription: () => `Aktuelne nagradne igre brenda ${brand.value.name}. Pregled kampanja, rokova i uslova učešća na jednom mestu.`.slice(0, 160),
  ogUrl: canonical,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  robots: computed(() => (totalCount.value < 1 ? 'noindex, follow' : 'index, follow')),
});

useHead(() => ({
  link: [{ rel: 'canonical', href: canonical.value }],
}));

const { setJsonLd, breadcrumbs, itemList } = useStructuredData();
setJsonLd(`ld-brand-${slug}`, () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Brendovi', url: '/brendovi' },
    { name: brand.value.name, url: brandPath(brand.value.slug || slug) },
  ]),
  itemList(`${brand.value.name} nagradne igre`, giveaways.value),
]);
</script>

<template>
  <div class="brand-page">
    <section class="brand-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <span aria-hidden="true">/</span>
          <NuxtLink to="/brendovi">Brendovi</NuxtLink>
          <span aria-hidden="true">/</span>
          <span class="current">{{ brand.name }}</span>
        </nav>

        <div class="hero-card">
          <div class="brand-mark" aria-hidden="true">
            <img v-if="brand.logoUrl" :src="brand.logoUrl" :alt="''" class="brand-logo" />
            <span v-else>{{ brand.name.charAt(0).toUpperCase() }}</span>
          </div>
          <div class="hero-copy">
            <span class="eyebrow">Brend</span>
            <h1>{{ brand.name }} nagradne igre</h1>
            <p>Aktuelne nagradne igre i kampanje brenda {{ brand.name }}. Proveri rok prijave, uslove učešća i nagrade.</p>
          </div>
          <div class="hero-count">
            <strong>{{ totalCount }}</strong>
            <span>{{ totalCount === 1 ? 'aktivna nagradna igra' : 'aktivnih nagradnih igara' }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="brand-feed container">
      <div class="feed-head">
        <h2 class="section-title">Aktivne nagradne igre</h2>
        <NuxtLink to="/brendovi" class="btn btn-outline">Svi brendovi</NuxtLink>
      </div>

      <div v-if="giveaways.length > 0" class="giveaways-grid">
        <GiveawayCard v-for="g in giveaways" :key="g.id" :giveaway="g" />
      </div>
      <div v-else class="empty-state">
        <span class="empty-icon" aria-hidden="true">🏷️</span>
        <h2>Trenutno nema aktivnih igara</h2>
        <p>Kada brend {{ brand.name }} objavi novu nagradnu igru, pojaviće se ovde.</p>
        <NuxtLink to="/nagradne-igre" class="btn btn-primary">Sve nagradne igre</NuxtLink>
      </div>
    </section>

    <section v-if="expired.length" class="brand-expired container">
      <div class="section-head">
        <h2>Završene {{ brand.name }} nagradne igre</h2>
        <p>Prethodne kampanje pomažu da prepoznaš ritam nagrada i organizatora.</p>
      </div>
      <div class="giveaways-grid">
        <GiveawayCard v-for="g in expired" :key="g.id" :giveaway="g" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.brand-page { padding-bottom: 80px; }
.brand-hero {
  padding: 34px 0 40px;
  background:
    radial-gradient(700px circle at 12% 20%, rgba(214, 65, 35, 0.1), transparent 60%),
    radial-gradient(520px circle at 88% 0%, rgba(244, 179, 42, 0.12), transparent 55%),
    var(--bg-soft);
}
.breadcrumb { display:flex; align-items:center; gap:8px; margin-bottom:22px; font-size:13px; color:var(--text-muted); flex-wrap:wrap; }
.breadcrumb a { color:var(--text-muted); text-decoration:none; }
.breadcrumb a:hover { color:var(--primary); }
.breadcrumb .current { color:var(--heading); font-weight:600; }
.hero-card {
  display:flex; align-items:center; gap:22px; padding:28px 30px;
  background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-lg); box-shadow:var(--shadow-sm);
}
.brand-mark { width:68px; height:68px; border-radius:20px; display:grid; place-items:center; font-size:30px; font-weight:800; background:var(--primary-soft); color:var(--primary); overflow:hidden; flex-shrink:0; }
.brand-logo { width:100%; height:100%; object-fit:cover; }
.hero-copy { flex:1; }
.eyebrow { display:inline-block; margin-bottom:8px; font-size:11px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:var(--primary); }
.hero-copy h1 { margin-bottom:8px; font-size:clamp(28px,3.5vw,40px); font-weight:800; letter-spacing:-.04em; color:var(--heading); }
.hero-copy p { max-width:680px; line-height:1.65; color:var(--text-muted); }
.hero-count { padding:14px 18px; text-align:center; background:var(--surface-2); border:1px solid var(--border); border-radius:var(--radius-md); }
.hero-count strong { display:block; font-family:var(--font-heading); font-size:28px; font-weight:800; color:var(--primary); line-height:1; }
.hero-count span { display:block; margin-top:4px; font-size:12px; color:var(--text-muted); max-width:110px; }
.brand-feed { padding-top:34px; }
.feed-head, .section-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; margin-bottom:24px; flex-wrap:wrap; }
.section-title, .section-head h2 { font-size:clamp(24px,3vw,32px); font-weight:800; letter-spacing:-.03em; color:var(--heading); }
.section-head p { margin-top:6px; color:var(--text-muted); line-height:1.6; }
.giveaways-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:26px; }
.empty-state { padding:56px 28px; text-align:center; background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-lg); }
.empty-icon { display:block; font-size:40px; margin-bottom:12px; }
.empty-state h2 { margin-bottom:8px; font-size:24px; color:var(--heading); }
.empty-state p { max-width:520px; margin:0 auto 18px; color:var(--text-muted); line-height:1.6; }
.brand-expired { padding-top:56px; }
@media (max-width: 980px) { .giveaways-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .hero-card{flex-wrap:wrap;} }
@media (max-width: 640px) { .giveaways-grid { grid-template-columns:1fr; } .hero-card{padding:22px;} .hero-count{width:100%;} .hero-count span{max-width:none;} }
</style>
