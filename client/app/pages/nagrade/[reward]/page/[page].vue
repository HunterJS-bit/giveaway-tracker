<script setup lang="ts">
const route = useRoute();
const reward = String(route.params.reward || '').toLowerCase();
const page = Number(route.params.page);

if (!Number.isFinite(page) || page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}
if (page === 1) {
  await navigateTo(`/nagrade/${reward}`, { redirectCode: 301 });
}
</script>

<template>
  <RewardHubPage :reward="reward" :page="page" />
</template>
