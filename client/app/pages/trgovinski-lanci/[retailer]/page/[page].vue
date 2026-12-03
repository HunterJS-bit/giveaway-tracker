<script setup lang="ts">
const route = useRoute();
const retailer = String(route.params.retailer || '').toLowerCase();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo(`/trgovinski-lanci/${retailer}`, { redirectCode: 301 });
}
</script>

<template>
  <RetailerHubPage :retailer="retailer" :page="page" />
</template>
