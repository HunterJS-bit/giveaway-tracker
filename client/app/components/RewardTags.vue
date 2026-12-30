<script setup lang="ts">
import { rewardPath } from '~/utils/rewards';

interface RewardTag {
  id?: string;
  slug: string;
  name: string;
}

const props = withDefaults(defineProps<{
  rewards?: RewardTag[] | null;
  compact?: boolean;
  limit?: number;
}>(), {
  rewards: () => [],
  compact: false,
  limit: 0,
});

const tags = computed(() => {
  const seen = new Set<string>();
  const resolved = (props.rewards || [])
    .filter((r): r is RewardTag => Boolean(r && r.slug && r.name))
    .filter((r) => {
      if (seen.has(r.slug)) return false;
      seen.add(r.slug);
      return true;
    });
  return props.limit > 0 ? resolved.slice(0, props.limit) : resolved;
});
</script>

<template>
  <div v-if="tags.length" class="reward-tags" :class="{ 'is-compact': compact }">
    <span v-if="!compact" class="reward-tags-label">Nagrade</span>
    <NuxtLink
      v-for="tag in tags"
      :key="tag.slug"
      :to="rewardPath(tag.slug)"
      class="reward-tag"
      :aria-label="`Prikaži sve nagradne igre sa nagradom ${tag.name}`"
    >
      <span class="reward-tag-icon" aria-hidden="true">🎁</span>
      {{ tag.name }}
    </NuxtLink>
  </div>
</template>

<style scoped>
.reward-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.reward-tags-label {
  margin-right: 2px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.reward-tag {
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

.reward-tag:hover {
  color: var(--primary);
  background: var(--primary-soft);
  border-color: var(--primary);
}

.reward-tag-icon {
  font-size: 12px;
  line-height: 1;
}

.reward-tags.is-compact {
  gap: 6px;
  margin: 10px 0 0;
}

.reward-tags.is-compact .reward-tag {
  padding: 4px 8px;
  font-size: 11px;
}
</style>
