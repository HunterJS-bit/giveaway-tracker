<script setup lang="ts">
const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/arhiva-dobitnika', { redirectCode: 301 });
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    base-path="/arhiva-dobitnika"
    :canonical-path="`/arhiva-dobitnika/page/${page}`"
    eyebrow="Arhiva dobitnika"
    icon="🏆"
    title="Arhiva dobitnika nagradnih igara"
    heading="Arhiva dobitnika nagradnih igara"
    description="Nagradne igre kojima je objavljen dobitnik. Pogledaj pobednike i detalje svake igre, ili pročitaj objave dobitnika."
    endpoint="/api/giveaways/winners"
    breadcrumb-parent-label="Dobitnici"
    breadcrumb-parent-path="/dobitnici"
    feed-title="Nagradne igre sa objavljenim dobitnicima"
    feed-link-path="/dobitnici"
    feed-link-label="Objave dobitnika"
    empty-title="Još nema arhiviranih dobitnika"
    empty-text="Čim organizatori objave dobitnike, pronaći ćeš ih ovde."
    empty-link="/dobitnici"
    empty-link-label="Objave dobitnika"
  />
</template>
