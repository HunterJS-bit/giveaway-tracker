<script setup lang="ts">
const config = useRuntimeConfig();
const auth = useAuth();
const route = useRoute();
const siteUrl = (config.public.siteUrl || '').replace(/\/+$/, '');
const ogImage = `${siteUrl}/og-image.jpg`;

// Initialize auth check on app load
onMounted(() => {
  auth.checkAuthStatus();
});

useSeoMeta({
  ogSiteName: 'Sve Nagradne Igre',
  ogType: 'website',
  twitterCard: 'summary_large_image',
  ogImage,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'Sve Nagradne Igre - pronađi svoju sledeću nagradu',
  twitterImage: ogImage,
  twitterImageAlt: 'Sve Nagradne Igre - pronađi svoju sledeću nagradu'
});

// Self-referencing hreflang. The site has one Serbian version for RS/HR/BIH,
// so sr-RS + x-default is accurate. Add hr-HR/bs only when real localized
// versions exist — pointing them at the same Serbian page would be misleading.
// Use the path (not the query) so filtered/paginated URLs don't emit duplicate
// hreflang targets.
const pageUrl = computed(() => `${siteUrl}${route.path}`);

// Analytics and Search Console use separate IDs: GTM containers (GTM-XXXX)
// are loaded via gtm.js, while GA4 measurement IDs (G-XXXX) use gtag.js.
const gscId = String(config.public.googleSearchConsoleId || '').trim();
const legacyAnalyticsId = String(config.public.googleAnalyticsId || '').trim();

// Older deployments put the GTM container ID into NUXT_PUBLIC_GA_ID. Detect it
// so tracking keeps working until that variable is renamed to NUXT_PUBLIC_GTM_ID.
const configuredGtmId = String(config.public.googleTagManagerId || '').trim();
const gtmCandidate = configuredGtmId || (/^GTM-/i.test(legacyAnalyticsId) ? legacyAnalyticsId : '');
const isGtmId = /^GTM-[A-Z0-9]+$/i.test(gtmCandidate);
const ga4Id = /^G-[A-Z0-9]+$/i.test(legacyAnalyticsId) ? legacyAnalyticsId : '';
const trackingId = isGtmId ? gtmCandidate : ga4Id;

// Always load the configured tag when an ID is present, regardless of consent.
const analyticsAllowed = computed(() => !!trackingId);

useHead(() => {
  const meta: Array<Record<string, string>> = [];
  const script: Array<Record<string, any>> = [];

  if (gscId) {
    meta.push({ name: 'google-site-verification', content: gscId });
  }

  if (analyticsAllowed.value && isGtmId) {
    script.push({
      key: 'gtm',
      // GTM bootstrap. Keep the ID interpolated as a validated token only.
      innerHTML: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(trackingId)});`,
    });
  } else if (analyticsAllowed.value && ga4Id) {
    script.push({
      key: 'ga4-lib',
      src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trackingId)}`,
      async: true,
    });
    script.push({
      key: 'ga4-config',
      innerHTML: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(trackingId)});`,
    });
  }

  return {
    link: [
      { rel: 'alternate', hreflang: 'sr-RS', href: pageUrl.value },
      { rel: 'alternate', hreflang: 'x-default', href: pageUrl.value },
    ],
    meta,
    script,
  };
});

// Site-wide structured data: Organization + WebSite with an in-site search action.
const { setJsonLd, organization, webSite } = useStructuredData();
setJsonLd('ld-site', () => [organization(), webSite()]);
</script>

<template>
  <div class="app-layout">
    <!-- GTM noscript fallback (loads with the container, independent of consent UI). -->
    <noscript v-if="analyticsAllowed && isGtmId">
      <iframe
        :src="`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(trackingId)}`"
        height="0"
        width="0"
        style="display:none;visibility:hidden"
      />
    </noscript>
    <AppHeader />
    <main class="main-content">
      <NuxtPage />
    </main>
    <LazyAppFooter />
    <LazyToastContainer />
    <LazyCookieConsent />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.main-content {
  flex-grow: 1;
  padding-top: var(--header-height);
}
</style>
