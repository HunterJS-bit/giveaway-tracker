<script setup lang="ts">
import { getCategoryPlaceholderImage } from '~/utils/categoryImages';
import { categoryPath, getCategoryIcon, getCategoryLabel } from '~/utils/categories';
import { countryByCode, countryPath } from '~/utils/countries';
import { brandPath } from '~/utils/brands';
import { getRetailerHub, retailerPath, PLATFORM_HUBS, ENTRY_METHOD_HUBS } from '~/utils/hubs';
import {
  formatSerbianDate,
  formatSerbianShortDate,
  belgradeDateKey,
  stripSiteSuffix,
  truncateAtWord,
  plainTextFromHtml,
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
  description?: string;
  imageUrl: string;
  entryUrl: string;
  category: string;
  brand: string;
  brandId?: string;
  brandSlug?: string | null;
  prize?: string;
  prizeValue?: string | number;
  formattedPrizeValue?: string;
  currency: string;
  status: string;
  isFeatured?: boolean;
  isVerified?: boolean;
  country?: string;
  platform?: string;
  requiresReceipt?: boolean;
  isFree?: boolean;
  retailers?: string[];
  rewards?: RewardRef[];
  winnerName?: string | null;
  winnerAnnouncedAt?: string | null;
  howToEnter?: string | null;
  entryMechanic?: string | null;
  ageLimit?: string | null;
  residencyLimit?: string | null;
  winnerAnnouncementInfo?: string | null;
  officialRulesUrl?: string | null;
  lastVerifiedAt?: string | null;
  startDate?: string;
  endDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

const normalizePhrase = (value?: string) => (value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[„“”"'`’\s\-–—.,!?;:()\[\]]+/g, '');

const includesPhrase = (haystack?: string, needle?: string) => {
  const normalizedNeedle = normalizePhrase(needle);
  return Boolean(normalizedNeedle) && normalizePhrase(haystack).includes(normalizedNeedle);
};

const isSpecificPrize = (value?: string) => {
  const prize = (value || '').trim();
  if (!prize || prize.length > 70) return false;
  if (/^https?:\/\//i.test(prize)) return false;
  return !/(nagradn|igra|prijav|učestvuj|ucestvuj|kupi|vodi|pobede|poklanja)/i.test(prize);
};

const route = useRoute();
const routeParam = computed(() => String(route.params.slug || ''));
const config = useRuntimeConfig();
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '');
const { giveaways } = useGiveaways();
const { categories } = useCategories();
const { isFavorite, toggleFavorite } = useFavorites();
const { nowTs, registerCountdown, unregisterCountdown, getCountdown, getTimeLeft } = useCountdown();
const { sanitizeHtml } = useSanitize();

// Start detail and similar requests together so both resolve in parallel.
const detailRequest = useAsyncData(
  () => `giveaway-${routeParam.value}`,
  (_nuxtApp, { signal }) => $fetch<Giveaway>(
    `${config.public.apiBase}/api/giveaways/${encodeURIComponent(routeParam.value)}`,
    { signal },
  ),
  {
    getCachedData(key, nuxtApp) {
      // Reuse the full SSR result during hydration only. SPA param changes
      // always fetch the new giveaway instead of showing stale content.
      return nuxtApp.isHydrating
        ? (nuxtApp.payload.data[key] || nuxtApp.static.data[key])
        : undefined;
    },
  },
);

const similarRequest = useAsyncData(
  () => `similar-${routeParam.value}`,
  async (_nuxtApp, { signal }) => {
    try {
      return await $fetch<Giveaway[]>(
        `${config.public.apiBase}/api/giveaways/${encodeURIComponent(routeParam.value)}/similar`,
        { signal },
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err;
      return [];
    }
  },
  {
    getCachedData(key, nuxtApp) {
      return nuxtApp.isHydrating
        ? (nuxtApp.payload.data[key] || nuxtApp.static.data[key])
        : undefined;
    },
  },
);

const { data: result, error: fetchError, pending: detailPending } = await detailRequest;
const { data: similarData } = await similarRequest;

// Only accept data belonging to the current URL param — Nuxt temporarily
// copies the previous key's data into a new key while fetching.
const matchesRouteParam = (g: Giveaway | null | undefined) => {
  if (!g) return false;
  const p = routeParam.value;
  return g.id === p || g.slug === p || (!!g.slug && g.slug.toLowerCase() === p.toLowerCase());
};

const giveaway = computed<Giveaway | null>(() => {
  if (matchesRouteParam(result.value)) return result.value;
  return null;
});

const similarGiveaways = computed<Giveaway[]>(() => {
  const list = similarData.value || [];
  const currentId = giveaway.value?.id;
  return list.filter(g => g && g.id !== currentId);
});

const fetchErrorStatus = (err: unknown) => {
  const e = err as { statusCode?: number; status?: number; response?: { status?: number } } | null;
  const status = Number(e?.statusCode || e?.response?.status || e?.status || 0);
  if (status === 404) return { statusCode: 404, statusMessage: 'Nagradna igra nije pronađena' };
  return {
    statusCode: status >= 500 && status < 600 ? status : 503,
    statusMessage: 'Privremeno nedostupno — pokušaj ponovo za koji trenutak',
  };
};

if (fetchError.value) {
  throw createError(fetchErrorStatus(fetchError.value));
}
if (!giveaway.value && !detailPending.value) {
  throw createError({ statusCode: 404, statusMessage: 'Nagradna igra nije pronađena' });
}

// Keep the shared feed cache in sync with the full record.
watch(giveaway, (full) => {
  if (!full) return;
  const index = giveaways.value.findIndex((g: any) => g.id === full.id);
  if (index === -1) giveaways.value.push(full as any);
  else giveaways.value[index] = full as any;
}, { immediate: true });

// Permanent redirect from UUID or non-canonical casing to the canonical slug.
const redirectToCanonical = async (replace = false) => {
  const full = giveaway.value;
  const slug = full?.slug;
  const current = routeParam.value;
  if (!slug || slug === current) return;
  if (full.id === current || slug.toLowerCase() === current.toLowerCase()) {
    await navigateTo(`/nagradne-igre/${slug}`, { redirectCode: 301, replace });
  }
};
await redirectToCanonical();

if (import.meta.client) {
  watch(fetchError, (err) => {
    if (err) showError(createError(fetchErrorStatus(err)));
  });
  watch([routeParam, () => giveaway.value?.slug], () => {
    void redirectToCanonical(true);
  });
}

const giveawayId = computed(() => giveaway.value?.id || '');
const canonicalSlug = computed(() => giveaway.value?.slug || routeParam.value);
const canonicalPath = computed(() => `/nagradne-igre/${canonicalSlug.value}`);
const canonicalUrl = computed(() => `${siteUrl}${canonicalPath.value}`);

const brandName = computed(() => (giveaway.value?.brand || '').trim());
const brandUrl = computed(() => brandPath(giveaway.value?.brandSlug || giveaway.value?.brand));
const cleanTitle = computed(() => stripSiteSuffix(giveaway.value?.title) || 'Nagradna igra');

// Canonical H1: brand + giveaway title, with brand never duplicated.
const headingTitle = computed(() => {
  const title = cleanTitle.value;
  const brand = brandName.value;
  return brand && !includesPhrase(title, brand) ? `${brand} — ${title}` : title;
});

const mechanicShortLabel = computed(() => {
  const g = giveaway.value;
  if (!g) return 'Prema pravilima';
  if (g.requiresReceipt) return 'Sa fiskalnim računom';
  const platform = (g.platform || '').trim();
  if (platform && platform.toLowerCase() !== 'website') return platform;
  if (g.isFree) return 'Bez kupovine';
  return 'Sajt organizatora';
});

const seoTitle = computed(() => {
  if (!giveaway.value) return 'Detalji nagradne igre';
  const title = cleanTitle.value;
  const brand = brandName.value;
  const base = brand && !includesPhrase(title, brand)
    ? `${brand} nagradna igra — ${title}`
    : title;

  const hints: string[] = [];
  if (giveaway.value.requiresReceipt) hints.push('sa fiskalnim računom');
  else if (giveaway.value.isFree) hints.push('bez kupovine');
  const p = (giveaway.value.platform || '').toLowerCase();
  if (p === 'instagram') hints.push('na Instagramu');
  else if (p === 'facebook') hints.push('na Facebooku');
  else if (p === 'tiktok') hints.push('na TikToku');

  const hint = hints.find(h => !includesPhrase(base, h)) || '';
  if (hint && base.length + hint.length + 3 <= 58) {
    return truncateAtWord(`${base} — ${hint}`, 64);
  }
  return truncateAtWord(base, 58);
});

const specificPrize = computed(() => {
  const raw = (giveaway.value?.prize || '').split('\n')[0].trim();
  return isSpecificPrize(raw) ? raw : '';
});

const retailerLabels = computed(() => {
  const labels: string[] = [];
  for (const r of (giveaway.value?.retailers || [])) {
    const label = getRetailerHub(r)?.label || (r || '').trim();
    if (label && !labels.some(l => l.toLowerCase() === label.toLowerCase())) labels.push(label);
  }
  return labels;
});

const seoDescription = computed(() => {
  const g = giveaway.value;
  if (!g) {
    return truncateAtWord(
      `Detalji, rokovi prijave, nagrade, uslovi i zvanična pravila za nagradnu igru ${cleanTitle.value}.`,
      158,
    );
  }

  const parts: string[] = [headingTitle.value];

  const facts: string[] = [];
  if (g.requiresReceipt) facts.push('učešće sa fiskalnim računom');
  else if (g.isFree) facts.push('učešće bez kupovine');
  if (g.platform && g.platform.toLowerCase() !== 'website') facts.push(`platforma: ${g.platform}`);
  if (retailerLabels.value.length) facts.push(`trgovinski lanci: ${retailerLabels.value.slice(0, 3).join(', ')}`);
  if (specificPrize.value && !includesPhrase(headingTitle.value, specificPrize.value)) {
    facts.push(`nagrada: ${specificPrize.value}`);
  } else if (g.rewards?.length && !specificPrize.value) {
    facts.push(`nagrade: ${g.rewards.slice(0, 2).map(r => r.name).join(', ')}`);
  }
  if (facts.length) parts.push(`Učešće i nagrade — ${facts.join(', ')}`);

  const dates: string[] = [];
  if (g.startDate && formatSerbianShortDate(g.startDate)) dates.push(`početak ${formatSerbianShortDate(g.startDate)}`);
  if (g.endDate && formatSerbianShortDate(g.endDate)) dates.push(`kraj ${formatSerbianShortDate(g.endDate)}`);
  if (dates.length) parts.push(`Rokovi: ${dates.join(', ')}`);

  const plainDescription = plainTextFromHtml(g.description).slice(0, 200);
  if (plainDescription) parts.push(plainDescription);

  return truncateAtWord(`${parts.join('. ')}.`, 158);
});

const seoImage = computed(() => giveaway.value?.imageUrl || `${siteUrl}/og-image.jpg`);

useSeoMeta({
  title: seoTitle,
  ogTitle: seoTitle,
  description: seoDescription,
  ogDescription: seoDescription,
  ogImage: seoImage,
  ogUrl: canonicalUrl,
  ogType: 'article',
  articlePublishedTime: computed(() => giveaway.value?.createdAt || undefined),
  articleModifiedTime: computed(() => giveaway.value?.updatedAt || undefined),
  twitterCard: 'summary_large_image',
  twitterTitle: seoTitle,
  twitterDescription: seoDescription,
  twitterImage: seoImage,
});

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
}));

const jsonLd = computed(() => {
  const g = giveaway.value;
  const prizeAmount = Number(g?.prizeValue || 0);
  const description = plainTextFromHtml(g?.description) || seoDescription.value;
  const expired = g?.status === 'expired'
    || Boolean(g?.endDate && new Date(g.endDate).getTime() < nowTs.value);

  return {
    '@context': 'https://schema.org',
    '@type': 'Promotion',
    name: headingTitle.value,
    description,
    ...(g?.imageUrl ? { image: g.imageUrl } : {}),
    url: canonicalUrl.value,
    ...(g?.startDate ? { validFrom: g.startDate, startDate: g.startDate } : {}),
    ...(g?.endDate ? { endDate: g.endDate } : {}),
    ...(g?.brand ? { brand: { '@type': 'Brand', name: g.brand } } : {}),
    offers: {
      '@type': 'Offer',
      url: g?.entryUrl || canonicalUrl.value,
      ...(prizeAmount > 0 ? { price: prizeAmount, priceCurrency: g?.currency || 'RSD' } : {}),
      availability: expired ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      ...(g?.startDate ? { validFrom: g.startDate } : {}),
      ...(g?.endDate ? { validThrough: g.endDate } : {}),
    },
  };
});

useHead(() => ({
  script: [
    {
      key: 'giveaway-promotion-ld',
      type: 'application/ld+json',
      innerHTML: JSON.stringify(jsonLd.value),
    },
  ],
}));

const imageError = ref(false);
const placeholderError = ref(false);
const displayImage = computed(() => {
  if (imageError.value || !giveaway.value?.imageUrl) {
    return getCategoryPlaceholderImage(giveaway.value?.category || '');
  }
  return giveaway.value.imageUrl;
});

const handleImageError = () => {
  if (!giveaway.value?.imageUrl || imageError.value) {
    placeholderError.value = true;
    return;
  }
  imageError.value = true;
};

watch(routeParam, () => {
  imageError.value = false;
  placeholderError.value = false;
});

const showToast = ref(false);
const toastMessage = ref('');

const showToastMessage = (msg: string) => {
  toastMessage.value = msg;
  showToast.value = true;
  setTimeout(() => {
    showToast.value = false;
  }, 3000);
};

const shareGiveaway = async () => {
  if (!giveaway.value) return;

  const shareData = {
    title: headingTitle.value,
    text: `Pogledaj ovu nagradnu igru: ${headingTitle.value}`,
    url: window.location.href,
  };

  try {
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(window.location.href);
      showToastMessage('Link je kopiran!');
    }
  } catch (err: any) {
    if (err.name !== 'AbortError') {
      console.error('Error sharing:', err);
    }
  }
};

const timeLeft = computed(() => {
  if (!giveaway.value) return '';
  return getCountdown(giveawayId.value) || getTimeLeft(giveaway.value.endDate);
});

const isExpired = computed(() => {
  if (!giveaway.value) return false;
  if (giveaway.value.status === 'expired') return true;
  if (!giveaway.value.endDate) return false;
  return new Date(giveaway.value.endDate).getTime() < nowTs.value;
});

const isUrgent = computed(() => {
  if (isExpired.value) return false;
  return timeLeft.value !== 'Završeno' && timeLeft.value !== 'Aktuelno' && !timeLeft.value.includes('d');
});

const formattedStartDate = computed(() =>
  giveaway.value?.startDate ? formatSerbianDate(giveaway.value.startDate) : '',
);
const formattedEndDate = computed(() =>
  giveaway.value?.endDate ? formatSerbianDate(giveaway.value.endDate) : '',
);

const verifiedDate = computed(() =>
  giveaway.value?.lastVerifiedAt || giveaway.value?.updatedAt || giveaway.value?.createdAt || '',
);
const verifiedDateLabel = computed(() => formatSerbianDate(verifiedDate.value));
const winnerAnnouncedDateLabel = computed(() =>
  giveaway.value?.winnerAnnouncedAt ? formatSerbianDate(giveaway.value.winnerAnnouncedAt) : '',
);

onMounted(() => {
  if (giveaway.value?.endDate) {
    registerCountdown(giveawayId.value, giveaway.value.endDate);
  }
});

watch(
  () => [giveawayId.value, giveaway.value?.endDate] as const,
  ([id, endDate], oldVal) => {
    if (oldVal?.[0] && oldVal[0] !== id) unregisterCountdown(oldVal[0]);
    if (id && endDate) registerCountdown(id, endDate);
  },
);

onUnmounted(() => {
  if (giveawayId.value) unregisterCountdown(giveawayId.value);
});

const categoryLabel = computed(() => getCategoryLabel(giveaway.value?.category, categories.value));
const categoryIcon = computed(() => getCategoryIcon(giveaway.value?.category, categories.value));
const categoryUrl = computed(() => categoryPath(giveaway.value?.category));
const countryHub = computed(() => countryByCode(giveaway.value?.country));
const countryUrl = computed(() => (countryHub.value ? countryPath(countryHub.value.slug) : ''));
const countryLabel = computed(() => countryHub.value?.name || giveaway.value?.country || '');

// Section 1: How to enter.
const howToEnterSteps = computed<string[]>(() =>
  (giveaway.value?.howToEnter || '')
    .split('\n')
    .map(line => line.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean),
);

const platformHubKey = computed(() => {
  const p = (giveaway.value?.platform || '').trim().toLowerCase();
  if (p === 'instagram' || p === 'facebook' || p === 'tiktok') return p;
  return 'website';
});
const platformHubPath = computed(() => `/nagradne-igre/${platformHubKey.value}`);
const platformHubLabel = computed(() => PLATFORM_HUBS[platformHubKey.value]?.label || 'Sajtovi');

const receiptHubPath = computed(() =>
  ENTRY_METHOD_HUBS['sa-fiskalnim-racunom'].path || '/nagradne-igre-sa-fiskalnim-racunima',
);
const freeHubPath = computed(() =>
  ENTRY_METHOD_HUBS['bez-kupovine'].path || '/besplatne-nagradne-igre',
);

// Section 2: Prizes.
const prizeLines = computed(() =>
  (giveaway.value?.prize || '')
    .split('\n')
    .map(line => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean),
);
const hasPrizeValue = computed(() => Number(giveaway.value?.prizeValue || 0) > 0);
const hasAnyPrizeInfo = computed(() =>
  prizeLines.value.length > 0 || (giveaway.value?.rewards?.length || 0) > 0 || hasPrizeValue.value,
);

// Section 4: Winner announcement + official rules.
const officialRulesHref = computed(() => giveaway.value?.officialRulesUrl || giveaway.value?.entryUrl || '');
const hasAnnouncedWinner = computed(() => Boolean(giveaway.value?.winnerName?.trim()));
const winnerAnnouncementText = computed(() =>
  giveaway.value?.winnerAnnouncementInfo?.trim()
  || (hasAnnouncedWinner.value
    ? `Dobitnik je objavljen${winnerAnnouncedDateLabel.value ? ` (${winnerAnnouncedDateLabel.value})` : ''}. Detalje objave i eventualne dodatne provere pronaći ćeš u zvaničnim pravilima organizatora.`
    : 'Objava pobednika se vrši prema zvaničnim pravilima organizatora — proveri tačan termin na zvaničnoj stranici kampanje.'),
);

const ageLimitText = computed(() =>
  giveaway.value?.ageLimit?.trim() || 'Prema zvaničnim pravilima organizatora',
);
const residencyText = computed(() => {
  const custom = giveaway.value?.residencyLimit?.trim();
  if (custom) return custom;
  if (countryLabel.value) return `${countryLabel.value} — prema zvaničnim pravilima organizatora`;
  return 'Prema zvaničnim pravilima organizatora';
});

// Mechanic links (platform + entry method + retailers).
const retailerHubLinks = computed(() => {
  const seen = new Map<string, { slug: string; label: string; to: string }>();
  for (const raw of (giveaway.value?.retailers || [])) {
    const slug = (raw || '').trim().toLowerCase();
    if (!slug || seen.has(slug)) continue;
    seen.set(slug, { slug, label: getRetailerHub(slug)?.label || slug, to: retailerPath(slug) });
  }
  return [...seen.values()].slice(0, 6);
});

const mechanicLinks = computed(() => {
  const links: { key: string; label: string; to: string }[] = [
    { key: 'platform', label: `${platformHubLabel.value === 'Instagram' ? 'Na Instagramu' : platformHubLabel.value === 'Facebook' ? 'Na Facebooku' : platformHubLabel.value === 'TikTok' ? 'Na TikToku' : 'Nagradne igre na sajtovima'}`, to: platformHubPath.value },
  ];
  if (giveaway.value?.requiresReceipt) {
    links.push({ key: 'receipt', label: 'Sa fiskalnim računom', to: receiptHubPath.value });
  }
  if (giveaway.value?.isFree && !giveaway.value?.requiresReceipt) {
    links.push({ key: 'free', label: 'Bez kupovine', to: freeHubPath.value });
  }
  return links;
});

const detailSummary = computed(() => {
  const g = giveaway.value;
  if (!g) return '';
  const brand = brandName.value ? `${brandName.value} ` : '';
  const category = categoryLabel.value ? ` u kategoriji ${categoryLabel.value}` : '';
  const entry = g.requiresReceipt
    ? 'za učešće je potreban fiskalni račun'
    : g.isFree
      ? 'učešće je besplatno (bez kupovine)'
      : 'uslove učešća proveri u pravilima organizatora';
  const deadline = formattedEndDate.value ? `, rok prijave do ${formattedEndDate.value}` : '';
  return `${brand}nagradna igra${category}: ${entry}${deadline}.`;
});

// Breadcrumb schema mirrors the breadcrumb shown above the detail content.
const { setJsonLd, breadcrumbs } = useStructuredData();
setJsonLd('ld-detail-breadcrumb', () => breadcrumbs([
  { name: 'Početna', url: '/' },
  { name: 'Nagradne igre', url: '/nagradne-igre' },
  { name: categoryLabel.value || 'Kategorija', url: categoryUrl.value },
  { name: headingTitle.value, url: canonicalPath.value },
]));
</script>

<template>
  <div class="giveaway-details-page">
    <div class="container">
      <!-- Always render content in the shell while loading a new slug on SPA nav
           so <main> never becomes empty and <title> never loses its subject. -->
      <section v-if="!giveaway" class="detail-loading-card" aria-live="polite">
        <h1 class="loading-title">{{ headingTitle }}</h1>
        <p>Učitavanje detalja, rokova i pravila nagradne igre...</p>
      </section>

      <template v-else>
        <!-- Breadcrumb -->
        <nav class="breadcrumb reveal" style="--delay: 0s" aria-label="Putanja">
          <NuxtLink to="/">Početna</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <NuxtLink to="/nagradne-igre">Nagradne igre</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <NuxtLink :to="categoryUrl">{{ categoryLabel }}</NuxtLink>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <span class="current">{{ headingTitle }}</span>
        </nav>

        <!-- Hero: media + summary -->
        <section class="detail-hero">
          <div class="hero-media reveal" style="--delay: 0.06s">
            <NuxtImg
              v-if="!placeholderError"
              :src="displayImage"
              :alt="`${headingTitle} - ${categoryLabel} nagradna igra`"
              class="main-image"
              format="webp"
              preload
              fetchpriority="high"
              @error="handleImageError"
            />
            <div
              v-else
              class="main-image main-image-placeholder"
              role="img"
              :aria-label="`${cleanTitle} - ${categoryLabel} nagradna igra`"
            >
              <span class="placeholder-icon" aria-hidden="true">{{ categoryIcon }}</span>
            </div>
            <div class="media-badges">
              <span class="media-category">
                {{ categoryLabel }}
              </span>
              <span v-if="giveaway.isFeatured" class="media-featured">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2Z" />
                </svg>
                Izdvojeno
              </span>
            </div>
            <div class="media-timer" :class="{ urgent: isUrgent, expired: isExpired }">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {{ isExpired ? 'Završeno' : timeLeft }}
            </div>
          </div>

          <div class="hero-summary reveal" style="--delay: 0.14s">
            <div class="summary-topline">
              <span class="status-pill" :class="{ expired: isExpired }">
                <span class="status-dot" aria-hidden="true"></span>
                {{ isExpired ? 'Završena nagradna igra' : 'Aktivna nagradna igra' }}
              </span>
              <span v-if="giveaway.isVerified" class="verified-pill">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m20 6-11 11-5-5" />
                </svg>
                Provereno
              </span>
            </div>

            <h1 class="details-title">{{ headingTitle }}</h1>
            <p v-if="detailSummary" class="details-summary">{{ detailSummary }}</p>

            <div class="summary-meta">
              <div class="meta-box">
                <span class="meta-label">Organizator</span>
                <strong>
                  <NuxtLink
                    v-if="giveaway.brand"
                    :to="brandUrl"
                    class="brand-link"
                    :aria-label="`Prikaži sve nagradne igre brenda ${giveaway.brand}`"
                  >
                    {{ giveaway.brand }}
                  </NuxtLink>
                  <template v-else>Organizator kampanje</template>
                </strong>
              </div>
              <div class="meta-box">
                <span class="meta-label">Način učešća</span>
                <strong :title="giveaway.entryMechanic || mechanicShortLabel">{{ mechanicShortLabel }}</strong>
              </div>
            </div>

            <RetailerTags :retailers="giveaway.retailers" />

            <div class="deadline-box" :class="{ urgent: isUrgent, expired: isExpired }">
              <span class="deadline-icon" aria-hidden="true">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </span>
              <div class="deadline-copy">
                <span>Rok za učešće</span>
                <strong v-if="giveaway.endDate">
                  <time :datetime="belgradeDateKey(giveaway.endDate)">{{ formattedEndDate }}</time><template v-if="!isExpired && timeLeft"> · još {{ timeLeft }}</template>
                </strong>
                <strong v-else>Prema pravilima organizatora</strong>
              </div>
            </div>

            <p v-if="verifiedDateLabel" class="verified-line">
              Poslednji put provereno:
              <time :datetime="belgradeDateKey(verifiedDate)">{{ verifiedDateLabel }}</time>
            </p>

            <a
              v-if="!isExpired && giveaway.entryUrl"
              :href="giveaway.entryUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-primary btn-lg btn-full"
            >
              Učestvuj odmah
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </a>
            <div v-else class="expired-notice">
              <template v-if="isExpired">Ova nagradna igra je završena. Pogledaj slične aktivne nagradne igre ispod.</template>
              <template v-else>
                Prijava se vrši na zvaničnoj stranici organizatora.
                <a v-if="giveaway.entryUrl" :href="giveaway.entryUrl" target="_blank" rel="noopener noreferrer" class="inline-link">Otvori stranicu organizatora</a>
              </template>
            </div>

            <div class="share-row">
              <button type="button" class="btn btn-outline" @click="shareGiveaway">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="18" cy="5" r="2.6" />
                  <circle cx="6" cy="12" r="2.6" />
                  <circle cx="18" cy="19" r="2.6" />
                  <path d="m8.3 10.7 7.4-4.3M8.3 13.3l7.4 4.3" />
                </svg>
                Podeli
              </button>
              <button
                type="button"
                class="btn btn-outline favorite-toggle"
                :class="{ active: isFavorite(giveawayId) }"
                @click="toggleFavorite(giveawayId)"
              >
                <svg v-if="isFavorite(giveawayId)" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 21s-7.5-4.6-9.7-9.2C.6 8.4 2.5 4.8 6.1 4.1c2-.4 4 .5 5.9 3 1.9-2.5 3.9-3.4 5.9-3 3.6.7 5.5 4.3 3.8 7.7C19.5 16.4 12 21 12 21Z" />
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 21s-7.5-4.6-9.7-9.2C.6 8.4 2.5 4.8 6.1 4.1c2-.4 4 .5 5.9 3 1.9-2.5 3.9-3.4 5.9-3 3.6.7 5.5 4.3 3.8 7.7C19.5 16.4 12 21 12 21Z" />
                </svg>
                {{ isFavorite(giveawayId) ? 'Sačuvano' : 'Sačuvaj' }}
              </button>
            </div>

            <p class="external-note">
              Učešćem napuštaš naš sajt i prelaziš na zvaničnu stranicu organizatora.
            </p>
          </div>
        </section>

        <!-- Main content + sidebar -->
        <div class="detail-body">
          <div class="detail-main">
            <!-- O igri / opis organizatora -->
            <section class="content-card reveal" style="--delay: 0.18s">
              <div class="card-heading">
                <span class="heading-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15Z" />
                  </svg>
                </span>
                <h2>O ovoj nagradnoj igri</h2>
              </div>
              <div v-if="giveaway.description" class="description" v-html="sanitizeHtml(giveaway.description)"></div>
              <p v-else class="body-copy">
                Organizator ove kampanje je {{ giveaway.brand || 'organizator naveden u zvaničnim pravilima' }}. Na ovoj stranici pronaći ćeš sažetak načina učešća, nagrada, rokova i uslova, a obavezno pročitaj i zvanična pravila pre prijave.
              </p>
            </section>

            <!-- Kako učestvovati -->
            <section id="kako-ucestvovati" class="content-card reveal" style="--delay: 0.2s">
              <div class="card-heading">
                <span class="heading-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                </span>
                <h2>Kako učestvovati</h2>
              </div>

              <ol v-if="howToEnterSteps.length" class="steps-list">
                <li v-for="(step, index) in howToEnterSteps" :key="index">{{ step }}</li>
              </ol>

              <template v-else>
                <p class="body-copy">
                  Učešće se odvija prema pravilima organizatora, na sledeći način:
                </p>
                <ol class="steps-list">
                  <li>
                    Otvori originalnu stranicu nagradne igre{{ brandName ? ` (${brandName})` : '' }}
                    <template v-if="giveaway.entryUrl">
                      — <a :href="giveaway.entryUrl" target="_blank" rel="noopener noreferrer" class="inline-link">prijava i zvanični podaci kampanje</a>
                    </template>.
                  </li>
                  <li v-if="platformHubKey === 'instagram'">
                    Prati zvanični profil na Instagramu i izvrši uslove objave (lajk, komentar, tagovanje prijatelja ili objava u storyju — kako je navedeno u pravilima). Više sličnih kampanja pogledaj u rubrici <NuxtLink :to="platformHubPath">nagradne igre na Instagramu</NuxtLink>.
                  </li>
                  <li v-else-if="platformHubKey === 'facebook'">
                    Pronađi objavu kampanje na Facebooku i učestvuj prema opisu (komentar, lajk, prijava ili kviz). Pogledaj i druge <NuxtLink :to="platformHubPath">nagradne igre na Facebooku</NuxtLink>.
                  </li>
                  <li v-else-if="platformHubKey === 'tiktok'">
                    Učestvuj na TikToku prema pravilima kampanje (lajk, komentar, oznaka profila ili video). Sve aktivne kampanje na mreži pronađi na <NuxtLink :to="platformHubPath">nagradne igre na TikToku</NuxtLink>.
                  </li>
                  <li v-else>
                    Prijavi se popunjavanjem formulara na sajtu organizatora tačnim podacima. Pogledaj i druge <NuxtLink :to="platformHubPath">nagradne igre na sajtovima</NuxtLink>.
                  </li>
                  <li v-if="giveaway.requiresReceipt">
                    Očekivano je učešće uz kupovinu i <strong>fiskalni račun</strong> — sačuvaj račun jer je on dokaz o kupovini i prijavi. Sve igre sa ovim uslovom: <NuxtLink :to="receiptHubPath">nagradne igre sa fiskalnim računima</NuxtLink>.
                  </li>
                  <li v-else-if="giveaway.isFree">
                    Učešće je <strong>besplatno i bez kupovine</strong> — ne plaćaš učešće niti šalješ račun. Više sličnih kampanja: <NuxtLink :to="freeHubPath">besplatne nagradne igre bez kupovine</NuxtLink>.
                  </li>
                  <li>
                    Pošalji prijavu pre isteka roka{{ formattedEndDate ? ` (${formattedEndDate})` : '' }} i zadrži dokaz o prijavi do objave dobitnika.
                  </li>
                </ol>
              </template>

              <div class="mechanic-subblock">
                <h3>Način učešća i mehanika</h3>
                <p v-if="giveaway.entryMechanic" class="body-copy">{{ giveaway.entryMechanic }}</p>
                <ul class="fact-summary-list">
                  <li><span>Tip učešća:</span> <strong>{{ mechanicShortLabel }}</strong></li>
                  <li><span>Platforma:</span> <strong>{{ giveaway.platform || 'Sajt organizatora' }}</strong></li>
                  <li><span>Dokaz o kupovini:</span> <strong>{{ giveaway.requiresReceipt ? 'Da — potreban fiskalni račun' : (giveaway.isFree ? 'Ne — bez kupovine' : 'Prema pravilima organizatora') }}</strong></li>
                </ul>
                <div class="hub-chips">
                  <NuxtLink v-for="link in mechanicLinks" :key="link.key" :to="link.to" class="hub-chip">{{ link.label }}</NuxtLink>
                  <NuxtLink
                    v-for="r in retailerHubLinks"
                    :key="r.slug"
                    :to="r.to"
                    class="hub-chip"
                  >
                    {{ r.label }}
                  </NuxtLink>
                </div>
              </div>
            </section>

            <!-- Nagrade -->
            <section id="nagrade" class="content-card reveal" style="--delay: 0.22s">
              <div class="card-heading">
                <span class="heading-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 12v8.25a.75.75 0 0 1-.75.75H4.75a.75.75 0 0 1-.75-.75V12" />
                    <path d="M3 7.5h18v4.5H3z" />
                    <path d="M12 7.5V21M12 7.5S10.8 3 8.25 3 5.25 7.5 8.25 7.5H12Zm0 0s1.2-4.5 3.75-4.5 3 4.5 0 4.5H12Z" />
                  </svg>
                </span>
                <h2>Nagrade</h2>
              </div>

              <RewardTags :rewards="giveaway.rewards" compact />

              <ul v-if="prizeLines.length > 1" class="prize-list">
                <li v-for="(line, index) in prizeLines" :key="index">{{ line }}</li>
              </ul>
              <p v-else-if="prizeLines.length === 1" class="prize-main-text">{{ prizeLines[0] }}</p>

              <p v-if="hasPrizeValue" class="prize-value-line">
                Procenjena vrednost nagrade:
                <strong>{{ giveaway.formattedPrizeValue || giveaway.prizeValue }} {{ giveaway.currency }}</strong>
              </p>

              <p v-if="!hasAnyPrizeInfo" class="body-copy">
                Tačan spisak i broj nagrada za ovu kampanju naveden je u zvaničnim pravilima organizatora.
              </p>

              <div v-if="hasAnnouncedWinner" class="winner-box">
                <span class="winner-label">Objavljeni dobitnik</span>
                <strong>{{ giveaway.winnerName }}</strong>
                <span v-if="giveaway.winnerAnnouncedAt">
                  Datum objave: <time :datetime="belgradeDateKey(giveaway.winnerAnnouncedAt)">{{ winnerAnnouncedDateLabel }}</time>
                </span>
              </div>
            </section>

            <!-- Rokovi i objava dobitnika -->
            <section id="rokovi-i-dobitnik" class="content-card reveal" style="--delay: 0.24s">
              <div class="card-heading">
                <span class="heading-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <h2>Rokovi i objava dobitnika</h2>
              </div>

              <dl class="fact-list">
                <div class="fact-row">
                  <dt>Početak nagradne igre</dt>
                  <dd>
                    <time v-if="giveaway.startDate" :datetime="belgradeDateKey(giveaway.startDate)">{{ formattedStartDate }}</time>
                    <span v-else>Prema zvaničnim pravilima organizatora</span>
                  </dd>
                </div>
                <div class="fact-row">
                  <dt>Završetak i rok za učešće</dt>
                  <dd>
                    <time v-if="giveaway.endDate" :datetime="belgradeDateKey(giveaway.endDate)">{{ formattedEndDate }}</time>
                    <span v-else>Prema zvaničnim pravilima organizatora</span>
                  </dd>
                </div>
                <div class="fact-row fact-row-block">
                  <dt>Objava pobednika</dt>
                  <dd>
                    <p>{{ winnerAnnouncementText }}</p>
                    <p v-if="giveaway.winnerAnnouncedAt && !hasAnnouncedWinner" class="sub-note">
                      Datum objave: <time :datetime="belgradeDateKey(giveaway.winnerAnnouncedAt)">{{ winnerAnnouncedDateLabel }}</time>
                    </p>
                  </dd>
                </div>
              </dl>
            </section>

            <!-- Uslovi učešća i zvanična pravila (bez generičkih 3 koraka) -->
            <section id="uslovi-ucesca" class="content-card reveal" style="--delay: 0.26s">
              <div class="card-heading">
                <span class="heading-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  </svg>
                </span>
                <h2>Uslovi učešća i zvanična pravila</h2>
              </div>

              <dl class="fact-list">
                <div class="fact-row">
                  <dt>Uzrast</dt>
                  <dd><strong>{{ ageLimitText }}</strong></dd>
                </div>
                <div class="fact-row fact-row-block">
                  <dt>Teritorija / prebivalište</dt>
                  <dd>
                    <p>{{ residencyText }}</p>
                    <p v-if="countryUrl" class="sub-note">
                      Više kampanja za ovu teritoriju: <NuxtLink :to="countryUrl" class="inline-link">nagradne igre {{ countryLabel === 'Srbija' ? 'u Srbiji' : `— ${countryLabel}` }}</NuxtLink>
                    </p>
                  </dd>
                </div>
              </dl>

              <div class="official-links">
                <a
                  v-if="officialRulesHref"
                  :href="officialRulesHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-outline"
                >
                  Zvanična pravila i uslovi
                  <span aria-hidden="true">↗</span>
                </a>
                <a
                  v-if="giveaway.entryUrl"
                  :href="giveaway.entryUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-primary"
                >
                  Originalna stranica nagradne igre
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
              <p class="sub-note official-disclaimer">
                Sve nagradne igre objavljujemo informativno. Organizator kampanje je jedini nosilac izbora dobitnika, provere uslova i isporuke nagrada — obavezno proveri zvanična pravila na njegovom sajtu.
              </p>
            </section>

            <div class="reveal" style="--delay: 0.3s">
              <CommentSection :giveaway-id="giveawayId" />
            </div>
          </div>

          <aside class="detail-sidebar">
            <div class="sidebar-card reveal" style="--delay: 0.2s">
              <h3>Brzi pregled</h3>
              <ul class="info-list">
                <li>
                  <span>Kategorija</span>
                  <NuxtLink :to="categoryUrl" class="info-link">{{ categoryLabel }}</NuxtLink>
                </li>
                <li>
                  <span>Organizator</span>
                  <NuxtLink v-if="giveaway.brand" :to="brandUrl" class="info-link">{{ giveaway.brand }}</NuxtLink>
                  <strong v-else>Organizator kampanje</strong>
                </li>
                <li>
                  <span>Način učešća</span>
                  <strong>{{ mechanicShortLabel }}</strong>
                </li>
                <li v-if="giveaway.platform">
                  <span>Platforma</span>
                  <NuxtLink :to="platformHubPath" class="info-link">{{ platformHubLabel }}</NuxtLink>
                </li>
                <li v-if="giveaway.country">
                  <span>Zemlja</span>
                  <NuxtLink v-if="countryUrl" :to="countryUrl" class="info-link">{{ countryLabel }}</NuxtLink>
                  <strong v-else>{{ countryLabel }}</strong>
                </li>
                <li v-if="hasPrizeValue">
                  <span>Vrednost</span>
                  <strong>{{ giveaway.formattedPrizeValue || giveaway.prizeValue }} {{ giveaway.currency }}</strong>
                </li>
                <li v-if="giveaway.startDate">
                  <span>Početak</span>
                  <time :datetime="belgradeDateKey(giveaway.startDate)">{{ formattedStartDate }}</time>
                </li>
                <li>
                  <span>Rok za učešće</span>
                  <time v-if="giveaway.endDate" :datetime="belgradeDateKey(giveaway.endDate)">{{ formattedEndDate }}</time>
                  <strong v-else>Pravila organizatora</strong>
                </li>
                <li>
                  <span>Uzrast</span>
                  <strong>{{ giveaway.ageLimit?.trim() || 'Prema pravilima' }}</strong>
                </li>
                <li v-if="verifiedDateLabel">
                  <span>Provereno</span>
                  <time :datetime="belgradeDateKey(verifiedDate)">{{ formatSerbianShortDate(verifiedDate) }}</time>
                </li>
                <li>
                  <span>Status</span>
                  <strong :class="{ 'text-danger': isExpired, 'text-success': !isExpired }">
                    {{ isExpired ? 'Završena' : 'Aktivna' }}
                  </strong>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        <!-- Similar -->
        <section v-if="similarGiveaways.length > 0" class="similar-section reveal" style="--delay: 0.36s">
          <div class="similar-head">
            <div>
              <span class="eyebrow">Još prilika</span>
              <h2 class="section-title">Slične nagradne igre</h2>
            </div>
            <NuxtLink :to="categoryUrl" class="btn btn-outline">
              Sve u kategoriji
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </NuxtLink>
          </div>
          <div class="similar-grid">
            <GiveawayCard v-for="simGiveaway in similarGiveaways" :key="simGiveaway.id" :giveaway="simGiveaway" />
          </div>
        </section>
      </template>
    </div>

    <div class="toast" :class="{ 'toast-visible': showToast }">
      <span class="toast-icon">✓</span>
      {{ toastMessage }}
    </div>
  </div>
</template>

<style scoped>
.giveaway-details-page {
  padding: 30px 0 90px;
}

/* Reveal animation (never hides content with base opacity:0) */
@keyframes detailReveal {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.reveal {
  animation: detailReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0s) backwards;
}

.detail-loading-card {
  padding: 48px 30px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}
.loading-title { font-size: 26px; font-weight: 800; color: var(--heading); margin-bottom: 8px; }
.detail-loading-card p { color: var(--text-muted); }

/* Breadcrumb */
.breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
  font-size: 13px;
  color: var(--text-muted);
}

.breadcrumb svg {
  color: var(--border-strong);
  flex-shrink: 0;
}

.breadcrumb a {
  font-weight: 600;
  color: var(--text-muted);
}

.breadcrumb a:hover {
  color: var(--primary);
}

.breadcrumb .current {
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--heading);
  font-weight: 600;
}

/* Hero */
.detail-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(400px, 0.98fr);
  gap: 34px;
  align-items: start;
}

.hero-media {
  position: relative;
  min-height: 460px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--bg-muted);
  box-shadow: var(--shadow-md);
}

.main-image {
  width: 100%;
  height: 100%;
  min-height: 460px;
  max-height: 620px;
  object-fit: cover;
}

.main-image-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 55%),
    radial-gradient(circle at 75% 80%, color-mix(in srgb, var(--accent, var(--primary)) 15%, transparent), transparent 60%),
    var(--bg-muted);
}

.main-image-placeholder .placeholder-icon {
  font-size: 4.5rem;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.15));
}

.media-badges {
  position: absolute;
  top: 18px;
  left: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.media-category,
.media-featured {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 13px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.94);
  color: var(--heading);
  font-family: var(--font-heading);
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  box-shadow: 0 8px 20px rgba(16, 17, 22, 0.14);
  backdrop-filter: blur(8px);
}

.media-featured {
  background: var(--warning);
  color: #241700;
}

.media-timer {
  position: absolute;
  left: 18px;
  bottom: 18px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: var(--radius-pill);
  background: rgba(16, 17, 22, 0.72);
  color: #fff;
  font-family: var(--font-heading);
  font-size: 13px;
  font-weight: 700;
  backdrop-filter: blur(8px);
}

.media-timer.urgent {
  background: var(--accent);
  color: #2b1a00;
}

.media-timer.expired {
  background: rgba(16, 17, 22, 0.82);
  color: #c9cdd6;
}

/* Summary card */
.hero-summary {
  padding: 30px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.summary-topline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.status-pill,
.verified-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: var(--radius-pill);
  font-family: var(--font-heading);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.status-pill {
  background: var(--success-soft);
  color: var(--success);
}

.status-pill.expired {
  background: var(--bg-muted);
  color: var(--text-muted);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 18%, transparent);
}

.verified-pill {
  background: var(--primary-soft);
  color: var(--primary);
}

.details-title {
  margin-bottom: 8px;
  font-size: clamp(28px, 3.1vw, 42px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.04em;
  color: var(--heading);
}

.details-summary {
  margin-bottom: 20px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-muted);
}

.summary-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 14px;
}

.meta-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 13px 15px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.meta-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.meta-box strong {
  font-family: var(--font-heading);
  font-size: 14.5px;
  font-weight: 700;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-link {
  color: var(--primary);
  text-decoration: none;
}

.brand-link:hover {
  text-decoration: underline;
}

.deadline-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  margin-bottom: 12px;
  border-radius: var(--radius-sm);
  background: var(--warning-soft);
  border: 1px solid color-mix(in srgb, var(--warning) 22%, var(--border));
}

.deadline-box.urgent {
  background: var(--danger-soft);
  border-color: color-mix(in srgb, var(--danger) 24%, var(--border));
}

.deadline-box.expired {
  background: var(--bg-muted);
  border-color: var(--border);
}

.deadline-icon {
  flex-shrink: 0;
  color: var(--warning);
}

.deadline-box.urgent .deadline-icon {
  color: var(--danger);
}

.deadline-box.expired .deadline-icon {
  color: var(--text-muted);
}

.deadline-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.deadline-copy span {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.deadline-copy strong {
  font-family: var(--font-heading);
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}

.verified-line {
  margin-bottom: 18px;
  font-size: 12.5px;
  color: var(--text-muted);
}
.verified-line time { font-weight: 700; color: var(--heading); }

.expired-notice {
  padding: 16px;
  margin-bottom: 16px;
  border-radius: var(--radius-sm);
  background: var(--bg-muted);
  color: var(--text-muted);
  font-size: 13.5px;
  text-align: center;
}

.share-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 10px;
}

.favorite-toggle.active {
  color: var(--accent-strong);
  border-color: var(--accent-strong);
  background: var(--accent-soft);
}

.external-note {
  margin-top: 12px;
  font-size: 11.5px;
  line-height: 1.5;
  text-align: center;
  color: var(--text-muted);
}

/* Body */
.detail-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 28px;
  align-items: start;
  margin-top: 34px;
}

.detail-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}

.content-card {
  padding: 30px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
}

.card-heading h2 {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--heading);
}

.heading-icon {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--primary-soft);
  color: var(--primary);
}

.body-copy {
  margin-bottom: 14px;
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--body);
}

.description {
  font-size: 15.5px;
  line-height: 1.8;
  color: var(--body);
}

.description :deep(p) {
  margin-bottom: 14px;
}

.description :deep(p:last-child) {
  margin-bottom: 0;
}

.description :deep(h2),
.description :deep(h3),
.description :deep(h4) {
  margin: 22px 0 10px;
  font-size: 18px;
  color: var(--heading);
}

.description :deep(ul),
.description :deep(ol) {
  margin: 0 0 16px;
  padding-left: 22px;
}

.description :deep(ul) {
  list-style: disc;
}

.description :deep(ol) {
  list-style: decimal;
}

.description :deep(li) {
  margin-bottom: 6px;
}

.description :deep(a),
.inline-link {
  color: var(--primary);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.inline-link { font-size: inherit; }

.description :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius-sm);
  margin: 12px 0;
}

.steps-list {
  margin: 0 0 18px;
  padding-left: 24px;
  display: grid;
  gap: 12px;
  list-style: decimal;
}

.steps-list li {
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--body);
}

.steps-list a { color: var(--primary); text-decoration: underline; text-underline-offset: 2px; }

.mechanic-subblock {
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.mechanic-subblock h3 {
  margin-bottom: 10px;
  font-size: 16px;
  font-weight: 800;
  color: var(--heading);
}

.fact-summary-list {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
  display: grid;
  gap: 8px;
  font-size: 14px;
  color: var(--text-muted);
}
.fact-summary-list strong { color: var(--heading); font-weight: 600; }

.hub-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hub-chip {
  display: inline-flex;
  align-items: center;
  padding: 7px 12px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 999px;
  text-decoration: none;
}
.hub-chip:hover { border-color: var(--primary); color: var(--primary); }

.prize-list {
  margin: 14px 0 14px;
  padding-left: 22px;
  display: grid;
  gap: 8px;
  list-style: disc;
}
.prize-list li { font-size: 15px; line-height: 1.6; color: var(--body); }

.prize-main-text {
  margin: 14px 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.6;
  color: var(--heading);
}

.prize-value-line {
  margin-top: 10px;
  font-size: 14px;
  color: var(--text-muted);
}
.prize-value-line strong { color: var(--heading); font-size: 15px; }

.winner-box {
  margin-top: 18px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: var(--success-soft);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13.5px;
  color: var(--body);
}
.winner-box strong { font-size: 17px; color: var(--heading); }
.winner-label { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }

.fact-list {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.fact-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 18px;
  padding: 13px 0;
  border-bottom: 1px solid var(--border);
}
.fact-row:first-child { padding-top: 0; }
.fact-row:last-child { border-bottom: none; padding-bottom: 0; }
.fact-row dt { font-size: 13.5px; font-weight: 700; color: var(--text-muted); flex-shrink: 0; }
.fact-row dd { margin: 0; font-size: 14.5px; color: var(--heading); text-align: right; }
.fact-row dd strong { font-weight: 700; }
.fact-row-block { flex-direction: column; align-items: flex-start; gap: 6px; }
.fact-row-block dd { text-align: left; font-weight: 400; line-height: 1.65; }

.official-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.sub-note {
  margin-top: 6px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-muted);
}
.sub-note a { color: var(--primary); }
.official-disclaimer { margin-top: 16px; }

/* Sidebar */
.detail-sidebar {
  position: sticky;
  top: calc(var(--header-height) + 18px);
}

.sidebar-card {
  padding: 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.sidebar-card h3 {
  margin-bottom: 18px;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.info-list {
  display: flex;
  flex-direction: column;
}

.info-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  padding: 11px 0;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}

.info-list li:first-child {
  padding-top: 0;
}

.info-list li:last-child {
  border-bottom: none;
}

.info-list span {
  flex-shrink: 0;
  color: var(--text-muted);
}

.info-list strong,
.info-list time,
.info-link {
  font-family: var(--font-heading);
  font-size: 13px;
  font-weight: 700;
  text-align: right;
  color: var(--heading);
}

.info-list time { font-weight: 600; font-family: var(--font-body); }

.info-link {
  color: var(--primary);
}

.info-link:hover {
  color: var(--primary-hover);
}

.text-success {
  color: var(--success) !important;
}

.text-danger {
  color: var(--danger) !important;
}

/* Similar */
.similar-section {
  margin-top: 60px;
}

.similar-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.similar-head .section-title {
  font-size: clamp(24px, 3vw, 36px);
}

.similar-head .eyebrow {
  margin-bottom: 10px;
}

.similar-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

/* Toast */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%) translateY(100px);
  background: var(--heading);
  color: var(--bg);
  padding: 12px 24px;
  border-radius: var(--radius-pill);
  font-family: var(--font-heading);
  font-weight: 600;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  opacity: 0;
  transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
  z-index: 1000;
  box-shadow: var(--shadow-lg);
}

.toast.toast-visible {
  transform: translateX(-50%) translateY(0);
  opacity: 1;
}

.toast-icon {
  background: var(--success);
  color: #fff;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

@media (max-width: 1080px) {
  .detail-hero {
    grid-template-columns: 1fr;
  }

  .hero-media,
  .main-image {
    min-height: 360px;
    max-height: 500px;
  }

  .detail-body {
    grid-template-columns: 1fr;
  }

  .detail-sidebar {
    position: static;
    order: -1;
  }

  .similar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .giveaway-details-page {
    padding: 20px 0 64px;
  }

  .detail-hero {
    gap: 18px;
  }

  .hero-media,
  .main-image {
    min-height: 260px;
    max-height: 360px;
  }

  .hero-media {
    border-radius: var(--radius-lg);
  }

  .hero-summary {
    padding: 22px;
    border-radius: var(--radius-lg);
  }

  .details-title {
    font-size: 28px;
  }

  .summary-meta {
    grid-template-columns: 1fr;
  }

  .content-card {
    padding: 22px;
  }

  .fact-row:not(.fact-row-block) {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .fact-row dd {
    text-align: left;
  }

  .similar-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .similar-grid {
    grid-template-columns: 1fr;
  }

  .share-row {
    grid-template-columns: 1fr;
  }
  .detail-sidebar {
    display: none;
  }
}
</style>
