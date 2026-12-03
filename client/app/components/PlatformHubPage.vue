<script setup lang="ts">
import { PLATFORM_HUBS } from '~/utils/hubs';

const props = defineProps<{
  platform: string;
  page: number;
}>();

const hub = PLATFORM_HUBS[props.platform];
if (!hub) {
  throw createError({ statusCode: 404, statusMessage: 'Platforma nije pronađena' });
}

const basePath = `/nagradne-igre/${hub.slug}`;
const canonicalPath = props.page === 1 ? basePath : `${basePath}/page/${props.page}`;
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="`Platforma · ${hub.label}`"
    :icon="hub.icon"
    :title="hub.title"
    :heading="hub.heading"
    :description="hub.description"
    :query="{ platform: hub.platform || '' }"
    :empty-title="`Trenutno nema nagradnih igara na platformi ${hub.label}`"
    :empty-text="`Kada se pojave nove ${hub.label} nagradne igre, pronaći ćeš ih ovde. U međuvremenu pogledaj sve aktivne nagradne igre.`"
  />
</template>
