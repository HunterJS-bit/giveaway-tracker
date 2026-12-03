<template>
  <FilteredGiveawayPage
    :page="1"
    base-path="/nagradne-igre-sa-fiskalnim-racunima"
    canonical-path="/nagradne-igre-sa-fiskalnim-racunima"
    eyebrow="Fiskalni računi"
    icon="🧾"
    title="Nagradne igre sa fiskalnim računima"
    heading="Nagradne igre sa fiskalnim računima"
    description="Aktuelne nagradne igre u kojima je za učešće potreban fiskalni račun ili dokaz o kupovini. Proveri uslove pre prijave."
    :query="{ receipts: 1 }"
    empty-title="Trenutno nema igara sa fiskalnim računima"
    empty-text="Kada organizatori objave novu igru koja zahteva fiskalni račun, pojaviće se ovde. U međuvremenu pogledaj besplatne nagradne igre."
    empty-link="/besplatne-nagradne-igre"
    empty-link-label="Besplatne nagradne igre"
  />
</template>
