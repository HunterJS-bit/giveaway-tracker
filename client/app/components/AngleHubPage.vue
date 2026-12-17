<script setup lang="ts">
import type { HubConfig } from '~/utils/hubs';

const props = defineProps<{
  hub: HubConfig;
  page: number;
}>();

const hub = computed(() => props.hub);

if (!Number.isFinite(props.page) || props.page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const basePath = computed(() => hub.value.path || `/${hub.value.slug}`);
const canonicalPath = computed(() =>
  props.page === 1 ? basePath.value : `${basePath.value}/page/${props.page}`,
);

const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');

// Expired campaigns use the same filter but stay outside the active ItemList,
// so a small topic hub still has useful content without polluting the feed.
const { data: expiredData } = await useAsyncData(
  `angle-expired-${hub.value.slug}`,
  () => $fetch<{ data: any[]; totalCount: number }>(`${apiBase}/api/giveaways/expired`, {
    query: { ...(hub.value.query || {}), limit: 6 },
  }),
);

const expired = computed(() => expiredData.value?.data ?? []);

const { setJsonLd, faqPage } = useStructuredData();
if (hub.value.faqs?.length) {
  setJsonLd(`ld-angle-${hub.value.slug}`, () => faqPage(hub.value.faqs || []));
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="hub.eyebrow || hub.label"
    :icon="hub.icon"
    :title="hub.title"
    :heading="hub.heading"
    :description="hub.description"
    :query="hub.query || {}"
    :intro="hub.intro || []"
    :min-indexable-count="hub.minIndexableCount || 1"
    :empty-title="hub.emptyTitle || `Trenutno nema ${hub.label.toLowerCase()} nagradnih igara`"
    :empty-text="hub.emptyText || 'Kada se pojave nove igre, pronaći ćeš ih ovde. U međuvremenu pogledaj sve aktivne nagradne igre.'"
    :empty-link="hub.emptyLink || '/nagradne-igre'"
    :empty-link-label="hub.emptyLinkLabel || 'Sve nagradne igre'"
  >
    <template #below>
      <HubExpiredSection
        :items="expired"
        :title="`Završene ${hub.label.toLowerCase()} nagradne igre`"
      />
      <HubGuide
        :rules="hub.rules || []"
        :faqs="hub.faqs || []"
        :brands="hub.brands || []"
        :brands-title="`Organizatori koje često vidimo`"
      />
    </template>
  </FilteredGiveawayPage>
</template>
