<script setup lang="ts">
interface Giveaway {
  id: string;
  slug?: string;
  title: string;
  imageUrl: string;
  category: string;
  brand: string;
  prizeValue: string;
  formattedPrizeValue?: string;
  currency: string;
  status: string;
  entryCount: number;
  endDate?: string | null;
  isFeatured?: boolean;
  winnerName?: string | null;
}

const props = withDefaults(defineProps<{
  giveaways: Giveaway[];
  loading?: boolean;
  totalCount?: number;
  page?: number;
  totalPages?: number;
  pageSize?: number;
  hrefFor?: (page: number) => string;
  emptyIcon?: string;
  emptyTitle?: string;
  emptyText?: string;
  emptyLink?: string;
  emptyLinkLabel?: string;
}>(), {
  loading: false,
  totalCount: 0,
  page: 1,
  totalPages: 1,
  pageSize: 9,
  emptyIcon: '🔎',
  emptyTitle: 'Nema nagradnih igara',
  emptyText: 'Trenutno nema nagradnih igara koje odgovaraju ovom filteru.',
  emptyLink: '/nagradne-igre',
  emptyLinkLabel: 'Pogledaj sve nagradne igre',
});
</script>

<template>
  <div>
    <div v-if="loading && giveaways.length === 0" class="giveaways-grid">
      <SkeletonCard v-for="i in 6" :key="i" />
    </div>

    <div v-else-if="giveaways.length > 0" class="giveaways-grid">
      <GiveawayCard
        v-for="(giveaway, index) in giveaways"
        :key="giveaway.id"
        :giveaway="giveaway"
        :preload="index < 4"
      />
    </div>

    <div v-else-if="!loading" class="empty-state">
      <span class="empty-icon" aria-hidden="true">{{ emptyIcon }}</span>
      <h3>{{ emptyTitle }}</h3>
      <p>{{ emptyText }}</p>
      <NuxtLink :to="emptyLink" class="btn btn-primary">{{ emptyLinkLabel }}</NuxtLink>
    </div>

    <div v-if="loading && giveaways.length > 0" class="loading-spinner">
      <div class="spinner"></div>
      <p>Učitavanje nagradnih igara...</p>
    </div>

    <PaginationControls
      v-if="giveaways.length > 0 && totalPages > 1"
      :page="page"
      :total-pages="totalPages"
      :total-items="totalCount"
      :page-size="pageSize"
      :loading="loading"
      :href-for="hrefFor"
      @change="$emit('change', $event)"
    />
  </div>
</template>

<style scoped>
.giveaways-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 26px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 72px 24px;
  text-align: center;
  background: var(--surface);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-lg);
}

.empty-icon {
  font-size: 42px;
  margin-bottom: 4px;
}

.empty-state h3 {
  font-size: 22px;
}

.empty-state p {
  max-width: 480px;
  margin-bottom: 12px;
  color: var(--text-muted);
}

.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 34px;
  color: var(--text-muted);
  font-size: 14px;
}

@media (max-width: 1100px) {
  .giveaways-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .giveaways-grid {
    grid-template-columns: 1fr;
  }
}
</style>
