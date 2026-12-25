<template>
  <FilteredGiveawayPage
    :page="1"
    base-path="/arhiva-dobitnika"
    canonical-path="/arhiva-dobitnika"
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
