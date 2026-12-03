<script setup lang="ts">
const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/dobitnici', { redirectCode: 301 });
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    base-path="/dobitnici"
    :canonical-path="`/dobitnici/page/${page}`"
    eyebrow="Dobitnici"
    icon="🏆"
    title="Dobitnici nagradnih igara"
    heading="Dobitnici nagradnih igara"
    description="Pregled objavljenih dobitnika nagradnih igara. Proveri ko je osvojio nagradu i pogledaj detalje svake igre."
    endpoint="/api/giveaways/winners"
    empty-title="Još nema objavljenih dobitnika"
    empty-text="Čim organizatori objave dobitnike, pronaći ćeš ih ovde."
    empty-link="/nagradne-igre"
    empty-link-label="Sve nagradne igre"
  />
</template>
