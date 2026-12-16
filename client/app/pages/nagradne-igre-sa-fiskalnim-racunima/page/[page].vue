<script setup lang="ts">
import { ENTRY_METHOD_HUBS } from '~/utils/hubs';

const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/nagradne-igre-sa-fiskalnim-racunima', { redirectCode: 301 });
}

const hub = ENTRY_METHOD_HUBS['sa-fiskalnim-racunom'];
</script>

<template>
  <AngleHubPage :hub="hub" :page="page" />
</template>
