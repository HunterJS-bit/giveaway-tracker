<script setup lang="ts">
withDefaults(defineProps<{
  items?: any[];
  title?: string;
  description?: string;
}>(), {
  items: () => [],
  title: 'Završene nagradne igre',
  description: 'Prethodne kampanje pomažu da prepoznaš organizatore i ritam igara.',
});
</script>

<template>
  <section v-if="items.length" class="hub-expired container">
    <div class="hub-expired-head">
      <h2>{{ title }}</h2>
      <p>{{ description }}</p>
    </div>
    <div class="hub-expired-grid">
      <GiveawayCard v-for="item in items" :key="item.id" :giveaway="item" />
    </div>
  </section>
</template>

<style scoped>
.hub-expired {
  padding-top: 56px;
}

.hub-expired h2 {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--heading);
}

.hub-expired-head {
  margin-bottom: 26px;
}

.hub-expired-head p {
  max-width: 640px;
  margin-top: 6px;
  line-height: 1.6;
  color: var(--text-muted);
}

.hub-expired-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 26px;
}

@media (max-width: 900px) {
  .hub-expired-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .hub-expired-grid {
    grid-template-columns: 1fr;
  }

  .hub-expired {
    padding-top: 42px;
  }
}
</style>
