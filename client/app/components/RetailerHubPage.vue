<script setup lang="ts">
import { RETAILER_HUBS } from '~/utils/hubs';

const props = defineProps<{
  retailer: string;
  page: number;
}>();

const hub = RETAILER_HUBS[props.retailer];
if (!hub) {
  throw createError({ statusCode: 404, statusMessage: 'Trgovinski lanac nije pronađen' });
}

const basePath = `/trgovinski-lanci/${hub.slug}`;
const canonicalPath = props.page === 1 ? basePath : `${basePath}/page/${props.page}`;
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="`Trgovinski lanac · ${hub.label}`"
    :icon="hub.icon"
    :title="hub.title"
    :heading="hub.heading"
    :description="hub.description"
    :query="{ retailer: hub.slug }"
    :empty-title="`Trenutno nema ${hub.label} nagradnih igara`"
    :empty-text="`Kada ${hub.label} objavi novu nagradnu igru, pronaći ćeš je ovde. U međuvremenu pogledaj sve aktivne nagradne igre.`"
  />
</template>
