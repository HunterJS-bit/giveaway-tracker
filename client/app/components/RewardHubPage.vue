<script setup lang="ts">
import { rewardPath } from '~/utils/rewards';

const props = defineProps<{
  reward: string;
  page: number;
}>();

const slug = String(props.reward || '').trim().toLowerCase();
if (!slug) {
  throw createError({ statusCode: 404, statusMessage: 'Nagrada nije pronađena' });
}

if (!Number.isFinite(props.page) || props.page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');

const { data: rewardData, error: rewardError } = await useAsyncData(
  `reward-${slug}`,
  () => $fetch<any>(`${apiBase}/api/rewards/${encodeURIComponent(slug)}`),
);

if (rewardError.value || !rewardData.value) {
  throw createError({ statusCode: 404, statusMessage: 'Nagrada nije pronađena' });
}

const reward = computed(() => rewardData.value);
const name = computed(() => String(reward.value?.name || slug));

const basePath = rewardPath(slug);
const canonicalPath = props.page === 1 ? basePath : `${basePath}/page/${props.page}`;

const title = computed(() => `${name.value} nagradne igre`);
const heading = computed(() => `Nagradne igre: ${name.value}`);
const description = computed(() => `Aktuelne nagradne igre u kojima možeš da osvojiš nagradu ${name.value}. Pregledaj sve igre povezane sa ovom nagradom na jednom mestu.`);

const { data: expiredData } = await useAsyncData(
  `reward-expired-${slug}`,
  () => $fetch<{ data: any[]; totalCount: number }>(`${apiBase}/api/giveaways/expired`, {
    query: { reward: slug, limit: 6 },
  }),
);
const expired = computed(() => expiredData.value?.data ?? []);
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="`Nagrada · ${name}`"
    icon="🎁"
    :title="title"
    :heading="heading"
    :description="description"
    :query="{ reward: slug }"
    :intro="[
      `Na ovoj strani su okupljene nagradne igre u kojima se kao nagrada pojavljuje ${name}.`,
      'Klikni na igru za detalje, uslove učešća i rok prijave.'
    ]"
    :min-indexable-count="1"
    :empty-title="`Trenutno nema igara za nagradu ${name}`"
    :empty-text="`Kada se pojavi nova nagradna igra sa nagradom ${name}, biće prikazana ovde.`"
  >
    <template #below>
      <HubExpiredSection
        :items="expired"
        :title="`Završene igre: ${name}`"
      />
    </template>
  </FilteredGiveawayPage>
</template>
