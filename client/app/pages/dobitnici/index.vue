<template>
  <FilteredGiveawayPage
    :page="1"
    base-path="/dobitnici"
    canonical-path="/dobitnici"
    eyebrow="Dobitnici"
    icon="🏆"
    title="Dobitnici nagradnih igara"
    heading="Dobitnici nagradnih igara"
    description="Pregled objavljenih dobitnika nagradnih igara. Proveri ko je osvojio nagradu i pogledaj detalje svake igre."
    endpoint="/api/giveaways/winners"
    empty-title="Još nema objavljenih dobitnika"
    empty-text="Čim organizatori objave dobitnike, pronaći ćeš ih ovde. U međuvremenu pogledaj aktivne nagradne igre."
    empty-link="/nagradne-igre"
    empty-link-label="Sve nagradne igre"
  />
</template>
