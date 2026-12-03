<script setup lang="ts">
const route = useRoute();
const rawPage = route.params.page as string;
const page = Number.parseInt(rawPage, 10);

if (!Number.isFinite(page) || page < 1 || String(page) !== rawPage) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

if (page === 1) {
  await navigateTo('/besplatne-nagradne-igre', { redirectCode: 301 });
}
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    base-path="/besplatne-nagradne-igre"
    :canonical-path="`/besplatne-nagradne-igre/page/${page}`"
    eyebrow="Bez kupovine"
    icon="🎁"
    title="Besplatne nagradne igre"
    heading="Besplatne nagradne igre"
    description="Nagradne igre u kojima učešće ne zahteva kupovinu. Izaberi igru, ispuni uslove i učestvuj bez trošenja novca."
    :query="{ free: 1 }"
    empty-title="Trenutno nema besplatnih nagradnih igara"
    empty-text="Nove besplatne nagradne igre objavljujemo redovno."
    empty-link="/nagradne-igre"
    empty-link-label="Sve nagradne igre"
  />
</template>
