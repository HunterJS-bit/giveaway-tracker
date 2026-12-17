<script setup lang="ts">
import { getRetailerHub, retailerPath } from '~/utils/hubs';

const props = withDefaults(defineProps<{
  retailers?: string[] | null;
  compact?: boolean;
  limit?: number;
}>(), {
  retailers: () => [],
  compact: false,
  limit: 0,
});

const tags = computed(() => {
  const unique = Array.from(new Set((props.retailers || []).filter(Boolean)));
  const resolved = unique
    .map(slug => ({ slug, hub: getRetailerHub(slug) }))
    .filter((item): item is { slug: string; hub: NonNullable<ReturnType<typeof getRetailerHub>> } => Boolean(item.hub));
  return props.limit > 0 ? resolved.slice(0, props.limit) : resolved;
});
</script>

<template>
  <div v-if="tags.length" class="retailer-tags" :class="{ 'is-compact': compact }">
    <span v-if="!compact" class="retailer-tags-label">Trgovinski lanci</span>
    <NuxtLink
      v-for="tag in tags"
      :key="tag.slug"
      :to="retailerPath(tag.slug)"
      class="retailer-tag"
      :aria-label="`Prikaži sve nagradne igre za ${tag.hub.label}`"
    >
      <span aria-hidden="true">{{ tag.hub.icon }}</span>
      {{ tag.hub.label }}
    </NuxtLink>
  </div>
</template>

<style scoped>
.retailer-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.retailer-tags-label {
  margin-right: 2px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.retailer-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 700;
  color: var(--heading);
  text-decoration: none;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
}

.retailer-tag:hover {
  color: var(--primary);
  background: var(--primary-soft);
  border-color: var(--primary);
}

.retailer-tags.is-compact {
  gap: 6px;
  margin: 10px 0 0;
}

.retailer-tags.is-compact .retailer-tag {
  padding: 4px 8px;
  font-size: 11px;
}
</style>
