<template>
  <FilteredGiveawayPage
    :page="1"
    base-path="/besplatne-nagradne-igre"
    canonical-path="/besplatne-nagradne-igre"
    eyebrow="Bez kupovine"
    icon="🎁"
    title="Besplatne nagradne igre"
    heading="Besplatne nagradne igre"
    description="Nagradne igre u kojima učešće ne zahteva kupovinu. Izaberi igru, ispuni uslove i učestvuj bez trošenja novca."
    :query="{ free: 1 }"
    empty-title="Trenutno nema besplatnih nagradnih igara"
    empty-text="Nove besplatne nagradne igre objavljujemo redovno. Pogledaj sve aktivne igre ili se vrati malo kasnije."
    empty-link="/nagradne-igre"
    empty-link-label="Sve nagradne igre"
  />
</template>
