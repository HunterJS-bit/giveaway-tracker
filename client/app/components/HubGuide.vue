<script setup lang="ts">
import type { HubFaq } from '~/utils/hubs';

withDefaults(defineProps<{
  rules?: string[];
  faqs?: HubFaq[];
  brands?: string[];
  guideTitle?: string;
  faqTitle?: string;
  brandsTitle?: string;
  brandsNote?: string;
}>(), {
  rules: () => [],
  faqs: () => [],
  brands: () => [],
  guideTitle: 'Pre prijave: šta proveriti',
  faqTitle: 'Česta pitanja',
  brandsTitle: 'Poznati organizatori',
  brandsNote: 'Spisak je informativan i ne znači da svaki brend trenutno ima aktivnu nagradnu igru.',
});
</script>

<template>
  <section v-if="rules.length || faqs.length || brands.length" class="hub-guide container">
    <div v-if="rules.length || brands.length" class="hub-guide-grid">
      <div v-if="rules.length">
        <h2>{{ guideTitle }}</h2>
        <ul class="rules-list">
          <li v-for="rule in rules" :key="rule">{{ rule }}</li>
        </ul>
      </div>
      <aside v-if="brands.length" class="guide-brands">
        <h3>{{ brandsTitle }}</h3>
        <div class="brand-chips">
          <span v-for="brand in brands" :key="brand">{{ brand }}</span>
        </div>
        <p class="guide-note">{{ brandsNote }}</p>
      </aside>
    </div>

    <div v-if="faqs.length" class="hub-faq">
      <h2>{{ faqTitle }}</h2>
      <details v-for="faq in faqs" :key="faq.question" class="faq-item">
        <summary>{{ faq.question }}</summary>
        <p>{{ faq.answer }}</p>
      </details>
    </div>
  </section>
</template>

<style scoped>
.hub-guide {
  padding-top: 56px;
}

.hub-guide-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 28px;
  padding: 32px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.hub-guide h2 {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--heading);
}

.rules-list {
  display: grid;
  gap: 12px;
  margin-top: 16px;
  padding: 0;
  list-style: none;
}

.rules-list li {
  position: relative;
  padding-left: 28px;
  line-height: 1.6;
  color: var(--text-muted);
}

.rules-list li::before {
  content: '✓';
  position: absolute;
  top: 0;
  left: 0;
  color: var(--primary);
  font-weight: 800;
}

.guide-brands {
  padding: 22px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.guide-brands h3 {
  margin-bottom: 12px;
  font-size: 15px;
  color: var(--heading);
}

.brand-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.brand-chips span {
  padding: 6px 10px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 999px;
}

.guide-note {
  margin-top: 14px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-muted);
}

.hub-faq {
  margin-top: 44px;
}

.hub-faq h2 {
  margin-bottom: 6px;
}

.faq-item {
  margin-top: 12px;
  padding: 18px 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.faq-item summary {
  font-weight: 700;
  color: var(--heading);
  cursor: pointer;
  list-style: none;
}

.faq-item summary::-webkit-details-marker {
  display: none;
}

.faq-item summary::after {
  content: '+';
  float: right;
  color: var(--primary);
  font-weight: 800;
}

.faq-item[open] summary::after {
  content: '−';
}

.faq-item p {
  margin-top: 10px;
  line-height: 1.65;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .hub-guide-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .hub-guide {
    padding-top: 42px;
  }

  .hub-guide-grid {
    padding: 24px;
  }
}
</style>
