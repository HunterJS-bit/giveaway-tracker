<script setup lang="ts">
const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/nagradne-igre-sa-fiskalnim-racunima', { redirectCode: 301 });
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    base-path="/nagradne-igre-sa-fiskalnim-racunima"
    :canonical-path="`/nagradne-igre-sa-fiskalnim-racunima/page/${page}`"
    eyebrow="Fiskalni računi"
    icon="🧾"
    title="Nagradne igre sa fiskalnim računima"
    heading="Nagradne igre sa fiskalnim računima"
    description="Aktuelne nagradne igre u kojima je za učešće potreban fiskalni račun ili dokaz o kupovini. Proveri uslove pre prijave."
    :query="{ receipts: 1 }"
    empty-title="Trenutno nema igara sa fiskalnim računima"
    empty-text="Kada organizatori objave novu igru koja zahteva fiskalni račun, pojaviće se ovde."
    empty-link="/besplatne-nagradne-igre"
    empty-link-label="Besplatne nagradne igre"
  />
</template>
