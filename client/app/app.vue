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

// Analytics and Search Console. The configured ID may be a GTM container
// (GTM-XXXX) or a GA4 measurement ID (G-XXXX); support both.
const analyticsId = String(config.public.googleAnalyticsId || '').trim();
const gscId = String(config.public.googleSearchConsoleId || '').trim();
const isGtmId = /^GTM-[A-Z0-9]+$/i.test(analyticsId);
const isGa4Id = /^G-[A-Z0-9]+$/i.test(analyticsId);

// Always load analytics when an ID is configured.
const analyticsAllowed = computed(() => !!analyticsId);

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
      innerHTML: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(analyticsId)});`,
    });
  } else if (analyticsAllowed.value && isGa4Id) {
    script.push({
      key: 'ga4-lib',
      src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`,
      async: true,
    });
    script.push({
      key: 'ga4-config',
      innerHTML: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(analyticsId)});`,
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
    <!-- GTM noscript fallback (only when GTM is configured and consented). -->
    <noscript v-if="analyticsAllowed && isGtmId">
      <iframe
        :src="`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(analyticsId)}`"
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
