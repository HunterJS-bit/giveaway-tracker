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

// Google Analytics and Search Console scripts
const gaId = config.public.googleAnalyticsId;
const gscId = config.public.googleSearchConsoleId;

const headScripts = computed(() => {
  const scripts: any[] = [];

  // Google Search Console verification meta tag
  if (gscId) {
    scripts.push({
      name: 'google-site-verification',
      content: gscId,
    });
  }

  // Google Analytics (GA4)
  if (gaId) {
    scripts.push({
      script: `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');
      `,
      type: 'text/javascript',
    });
    scripts.push({
      src: `https://www.googletagmanager.com/gtag/js?id=${gaId}`,
      async: true,
    });
  }

  return scripts;
});

useHead(() => ({
  link: [
    { rel: 'alternate', hreflang: 'sr-RS', href: pageUrl.value },
    { rel: 'alternate', hreflang: 'x-default', href: pageUrl.value },
  ],
  meta: headScripts.value,
}));

// Site-wide structured data: Organization + WebSite with an in-site search action.
const { setJsonLd, organization, webSite } = useStructuredData();
setJsonLd('ld-site', () => [organization(), webSite()]);
</script>

<template>
  <div class="app-layout">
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
