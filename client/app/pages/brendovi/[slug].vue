<script setup lang="ts">
import { brandPath } from '~/utils/brands';
import { getRetailerHub, retailerPath, PLATFORM_HUBS, ENTRY_METHOD_HUBS } from '~/utils/hubs';
import {
  activeCampaignsCountLabel,
  giveawayNounLabel,
  truncateAtWord,
} from '~/utils/seo';

interface RewardRef {
  id?: string;
  slug: string;
  name: string;
}

interface Giveaway {
  id: string;
  slug?: string;
  title: string;
  imageUrl: string;
  category: string;
  brand: string;
  prize?: string;
  prizeValue: string;
  formattedPrizeValue?: string;
  currency: string;
  status: string;
  entryCount: number;
  endDate?: string | null;
  isFeatured?: boolean;
  winnerName?: string | null;
  retailers?: string[];
  rewards?: RewardRef[];
  platform?: string;
  requiresReceipt?: boolean;
  isFree?: boolean;
}

interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
}

interface BrandHubResponse {
  brand: Brand;
  giveaways: Giveaway[];
  expiredGiveaways: Giveaway[];
  totalCount: number;
}

const route = useRoute();
const routeParam = computed(() => String(route.params.slug || ''));
const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');

const { data, error, pending } = await useAsyncData(
  () => `brand-${routeParam.value}`,
  (_nuxtApp, { signal }) => $fetch<BrandHubResponse>(
    `${config.public.apiBase}/api/brands/${encodeURIComponent(routeParam.value)}`,
    { signal },
  ),
  {
    getCachedData(key, nuxtApp) {
      // Reuse SSR payload during hydration; SPA param changes always refetch.
      return nuxtApp.isHydrating
        ? (nuxtApp.payload.data[key] || nuxtApp.static.data[key])
        : undefined;
    },
  },
);

const fetchErrorData = (err: unknown) => {
  const e = err as { statusCode?: number; status?: number; response?: { status?: number } } | null;
  const status = Number(e?.statusCode || e?.response?.status || e?.status || 0);
  if (status === 404) return { statusCode: 404, statusMessage: 'Brend nije pronađen' };
  return { statusCode: 503, statusMessage: 'Privremeno nedostupno — pokušaj ponovo za koji trenutak' };
};

if (error.value) {
  throw createError(fetchErrorData(error.value));
}
if (!data.value?.brand) {
  throw createError({ statusCode: 404, statusMessage: 'Brend nije pronađen' });
}

// Guard against data copied from a previous key while a new slug is fetching.
const matchesParam = (b: Brand | undefined, param: string) => {
  if (!b || !param) return false;
  return b.id === param
    || b.slug === param
    || (!!b.slug && b.slug.toLowerCase() === param.toLowerCase());
};

const brand = computed<Brand | null>(() =>
  matchesParam(data.value?.brand, routeParam.value) ? data.value!.brand : null,
);
const giveaways = computed(() => (brand.value ? data.value?.giveaways || [] : []));
const expired = computed(() => (brand.value ? data.value?.expiredGiveaways || [] : []));
const totalCount = computed(() => brand.value ? (data.value?.totalCount ?? giveaways.value.length) : 0);

// 301 to the canonical lowercase slug (handles /brendovi/Best, UUIDs, etc.).
const redirectIfNonCanonical = async () => {
  if (pending.value || error.value) return;
  const b = brand.value;
  if (b?.slug && routeParam.value !== b.slug) {
    await navigateTo(brandPath(b.slug), { redirectCode: 301, replace: true });
  }
};
await redirectIfNonCanonical();

if (import.meta.client) {
  watch(error, (err) => {
    if (err) showError(createError(fetchErrorData(err)));
  });
  watch([routeParam, () => data.value?.brand?.slug, pending], () => {
    void redirectIfNonCanonical();
  });
}

const fallbackBrandName = computed(() => {
  const pretty = routeParam.value
    .split(/[-_]/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return pretty || 'Brend';
});
const brandName = computed(() => brand.value?.name?.trim() || fallbackBrandName.value);

const pageTitle = computed(() => {
  const name = brandName.value;
  const title = totalCount.value > 0
    ? `${name} nagradne igre — ${activeCampaignsCountLabel(totalCount.value)}`
    : `${name} nagradne igre — arhiva kampanja`;
  return truncateAtWord(title, 68);
});

const shortPrizeNames = (items: Giveaway[]) => {
  const names: string[] = [];
  const push = (raw?: string | null) => {
    const value = (raw || '').split('\n')[0].trim().replace(/^[•\-*]\s*/, '');
    if (!value || value.length < 3 || value.length > 42 || /^https?:/i.test(value)) return;
    if (/(nagradn|prijav|učestvuj|ucestvuj)/i.test(value) && value.length > 26) return;
    if (names.some(n => n.toLowerCase() === value.toLowerCase())) return;
    names.push(value);
  };
  for (const g of items) {
    for (const r of (g.rewards || [])) push(r?.name);
    push(g.prize);
  }
  return names;
};

const metaDescription = computed(() => {
  const name = brandName.value;
  const active = giveaways.value;
  const prizes = shortPrizeNames(active).slice(0, 3);

  const retailers: string[] = [];
  for (const g of active) {
    for (const r of (g.retailers || [])) {
      const label = getRetailerHub(r)?.label || (r || '').trim();
      if (label && !retailers.some(x => x.toLowerCase() === label.toLowerCase())) retailers.push(label);
    }
  }

  const mechanics: string[] = [];
  if (active.some(g => g.requiresReceipt)) mechanics.push('sa fiskalnim računom');
  if (active.some(g => g.isFree && !g.requiresReceipt)) mechanics.push('bez kupovine');
  const platforms = [...new Set(active.map(g => (g.platform || '').trim()).filter(Boolean))];
  if (platforms.length === 1 && platforms[0].toLowerCase() !== 'website') {
    mechanics.push(`na ${platforms[0] === 'Instagram' ? 'Instagramu' : platforms[0] === 'TikTok' ? 'TikToku' : platforms[0] === 'Facebook' ? 'Facebooku' : platforms[0]}`);
  }

  if (totalCount.value > 0) {
    const highlights = [
      ...(prizes.length ? [`nagrade: ${prizes.join(', ')}`] : []),
      ...(retailers.length ? [`partneri: ${retailers.slice(0, 3).join(', ')}`] : []),
    ].join(' · ');
    const mech = mechanics.length ? ` Učešće ${mechanics.join(' ili ')}.` : '';
    const highlightPart = highlights ? ` ${highlights.charAt(0).toUpperCase()}${highlights.slice(1)}.` : '';
    return truncateAtWord(
      `Aktuelne nagradne igre brenda ${name} (${activeCampaignsCountLabel(totalCount.value)}).${highlightPart}${mech} Proveri rokove prijave i pravila.`,
      158,
    );
  }

  if (expired.value.length > 0) {
    const pastPrizes = shortPrizeNames(expired.value).slice(0, 2);
    const prizePart = pastPrizes.length ? ` Ranije nagrade: ${pastPrizes.join(', ')}.` : '';
    return truncateAtWord(
      `Trenutno nema aktivnih nagradnih igara brenda ${name}.${prizePart} Pogledaj završene kampanje i sačekaj novu akciju.`,
      158,
    );
  }

  return truncateAtWord(
    `${name} nagradne igre — pregled kampanja, rokova i pravila brenda ${name}. Pratimo nove akcije i objavljujemo ih čim se pojave.`,
    158,
  );
});

const countNounLabel = computed(() => giveawayNounLabel(totalCount.value));
const canonical = computed(() => `${siteUrl}${brandPath(brand.value?.slug || routeParam.value)}`);

useSeoMeta({
  title: pageTitle,
  ogTitle: pageTitle,
  description: metaDescription,
  ogDescription: metaDescription,
  ogUrl: canonical,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  robots: computed(() => (totalCount.value < 1 ? 'noindex, follow' : 'index, follow')),
});

useHead(() => ({
  link: [{ rel: 'canonical', href: canonical.value }],
}));

const { setJsonLd, breadcrumbs, itemList } = useStructuredData();
setJsonLd('ld-brand', () => [
  breadcrumbs([
    { name: 'Početna', url: '/' },
    { name: 'Brendovi', url: '/brendovi' },
    { name: brandName.value, url: brand.value ? brandPath(brand.value.slug) : route.path },
  ]),
  itemList(`${brandName.value} nagradne igre`, giveaways.value),
]);

// Internal links derived from the brand's real campaigns.
const retailerLinks = computed(() => {
  const seen = new Map<string, { slug: string; label: string; to: string }>();
  for (const g of [...giveaways.value, ...expired.value]) {
    for (const r of (g.retailers || [])) {
      const hub = getRetailerHub(r);
      const slug = (hub?.slug || r || '').trim().toLowerCase();
      if (!slug || seen.has(slug)) continue;
      seen.set(slug, { slug, label: hub?.label || r, to: retailerPath(slug) });
    }
  }
  return [...seen.values()].slice(0, 8);
});

const mechanicLinks = computed(() => {
  const items: { key: string; label: string; to: string }[] = [];
  const all = [...giveaways.value, ...expired.value];
  if (all.some(g => g.requiresReceipt)) {
    items.push({
      key: 'receipt',
      label: ENTRY_METHOD_HUBS['sa-fiskalnim-racunom'].label,
      to: ENTRY_METHOD_HUBS['sa-fiskalnim-racunom'].path || '/nagradne-igre-sa-fiskalnim-racunima',
    });
  }
  if (all.some(g => g.isFree && !g.requiresReceipt)) {
    items.push({
      key: 'free',
      label: 'Bez kupovine',
      to: ENTRY_METHOD_HUBS['bez-kupovine'].path || '/besplatne-nagradne-igre',
    });
  }
  for (const key of ['instagram', 'facebook', 'tiktok', 'website'] as const) {
    if (all.some(g => (g.platform || '').toLowerCase() === PLATFORM_HUBS[key].platform?.toLowerCase())) {
      items.push({
        key,
        label: PLATFORM_HUBS[key].label,
        to: `/nagradne-igre/${key}`,
      });
    }
  }
  return items;
});
</script>

<template>
  <div class="brand-page">
    <template v-if="!brand">
      <section class="brand-hero">
        <div class="container">
          <div class="hero-card">
            <div class="hero-copy">
              <span class="eyebrow">Brend</span>
              <h1>{{ brandName }} nagradne igre</h1>
              <p>Učitavanje aktuelnih kampanja, rokova i uslova učešća...</p>
            </div>
          </div>
        </div>
      </section>
    </template>

    <template v-else>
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
              <p>
                Aktuelne nagradne igre i kampanje brenda {{ brand.name }} — sa rokovima prijave,
                načinom učešća, nagradama i linkom ka zvaničnim pravilima na svakoj stranici igre.
              </p>
            </div>
            <div class="hero-count">
              <strong>{{ totalCount }}</strong>
              <span>{{ countNounLabel }}</span>
            </div>
          </div>
        </div>
      </section>

      <section v-if="mechanicLinks.length || retailerLinks.length" class="brand-links-section container">
        <div v-if="mechanicLinks.length" class="hub-link-group">
          <h2 class="hub-group-title">Kampanje po načinu učešća</h2>
          <div class="hub-chips">
            <NuxtLink v-for="m in mechanicLinks" :key="m.key" :to="m.to" class="hub-chip">
              {{ m.label }}
            </NuxtLink>
          </div>
        </div>
        <div v-if="retailerLinks.length" class="hub-link-group">
          <h2 class="hub-group-title">Prodavnice i partneri</h2>
          <div class="hub-chips">
            <NuxtLink v-for="r in retailerLinks" :key="r.slug" :to="r.to" class="hub-chip">
              {{ r.label }}
            </NuxtLink>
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
          <p>Kada brend {{ brand.name }} objavi novu nagradnu igru, pojaviće se ovde sa tačnim rokom i uslovima prijave.</p>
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

      <section class="brand-guide container">
        <div class="guide-card">
          <h2>Pre učešća u {{ brand.name }} nagradnoj igri</h2>
          <ul>
            <li>Otvori stranicu konkretne kampanje i proveri datum početka, rok za prijavu i kada se objavljuje dobitnik.</li>
            <li>Proveri način učešća: društvene mreže, prijava na sajtu ili kupovina sa fiskalnim računom.</li>
            <li>Obavezno pročitaj zvanična pravila i uslove organizatora pre slanja podataka ili dokaza o kupovini.</li>
          </ul>
        </div>
      </section>
    </template>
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
.hero-count span { display:block; margin-top:4px; font-size:12px; color:var(--text-muted); max-width:130px; }
.brand-links-section { padding-top:26px; display:flex; flex-wrap:wrap; gap:24px 48px; }
.hub-group-title { margin-bottom:10px; font-size:13px; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:var(--text-muted); }
.hub-chips { display:flex; flex-wrap:wrap; gap:8px; }
.hub-chip { display:inline-flex; padding:7px 12px; font-size:13px; font-weight:600; color:var(--heading); text-decoration:none; background:var(--surface); border:1px solid var(--border); border-radius:999px; }
.hub-chip:hover { border-color:var(--primary); color:var(--primary); }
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
.brand-guide { padding-top:48px; }
.guide-card { padding:28px 30px; background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-lg); }
.guide-card h2 { margin-bottom:14px; font-size:22px; font-weight:800; color:var(--heading); letter-spacing:-.02em; }
.guide-card ul { margin:0; padding-left:20px; display:grid; gap:8px; color:var(--text-muted); line-height:1.65; }
@media (max-width: 980px) { .giveaways-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .hero-card{flex-wrap:wrap;} }
@media (max-width: 640px) { .giveaways-grid { grid-template-columns:1fr; } .hero-card{padding:22px;} .hero-count{width:100%;} .hero-count span{max-width:none;} }
</style>
