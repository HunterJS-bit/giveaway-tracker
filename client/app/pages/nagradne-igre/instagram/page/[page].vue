<script setup lang="ts">
const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/nagradne-igre/instagram', { redirectCode: 301 });
}
</script>

<template>
  <PlatformHubPage platform="instagram" :page="page" />
</template>
