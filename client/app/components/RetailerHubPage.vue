<script setup lang="ts">
import { getRetailerHub } from '~/utils/hubs';

const props = defineProps<{
  retailer: string;
  page: number;
}>();

const hub = getRetailerHub(props.retailer);
if (!hub) {
  throw createError({ statusCode: 404, statusMessage: 'Trgovinski lanac nije pronađen' });
}

if (!Number.isFinite(props.page) || props.page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const basePath = `/trgovinski-lanci/${hub.slug}`;
const canonicalPath = props.page === 1 ? basePath : `${basePath}/page/${props.page}`;

const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');

const { data: expiredData } = await useAsyncData(
  `retailer-expired-${hub.slug}`,
  () => $fetch<{ data: any[]; totalCount: number }>(`${apiBase}/api/giveaways/expired`, {
    query: { retailer: hub.slug, limit: 6 },
  }),
);

const expired = computed(() => expiredData.value?.data ?? []);

const { setJsonLd, faqPage } = useStructuredData();
if (hub.faqs?.length) {
  setJsonLd(`ld-retailer-${hub.slug}`, () => faqPage(hub.faqs || []));
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="hub.eyebrow || `Trgovinski lanac · ${hub.label}`"
    :icon="hub.icon"
    :title="hub.title"
    :heading="hub.heading"
    :description="hub.description"
    :query="{ retailer: hub.slug }"
    :intro="hub.intro || []"
    :min-indexable-count="hub.minIndexableCount || 1"
    :empty-title="hub.emptyTitle || `Trenutno nema ${hub.label} nagradnih igara`"
    :empty-text="hub.emptyText || `Kada ${hub.label} objavi novu nagradnu igru, pronaći ćeš je ovde. U međuvremenu pogledaj sve aktivne nagradne igre.`"
  >
    <template #below>
      <HubExpiredSection
        :items="expired"
        :title="`Završene ${hub.label} nagradne igre`"
      />
      <HubGuide
        :rules="hub.rules || []"
        :faqs="hub.faqs || []"
        :brands="hub.brands || []"
      />
    </template>
  </FilteredGiveawayPage>
</template>
