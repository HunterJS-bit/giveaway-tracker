<script setup lang="ts">
import { COUNTRY_HUBS, countryPath } from '~/utils/countries';
import { getRetailerHub } from '~/utils/hubs';
import { activeCampaignsCountLabel, truncateAtWord } from '~/utils/seo';

const props = defineProps<{
  country: string;
  page: number;
}>();

const hub = COUNTRY_HUBS[props.country];
if (!hub) {
  throw createError({ statusCode: 404, statusMessage: 'Država nije pronađena' });
}

if (!Number.isFinite(props.page) || props.page < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Strana nije pronađena' });
}

const basePath = countryPath(hub.slug);
const canonicalPath = computed(() => (props.page === 1 ? basePath : `${basePath}/page/${props.page}`));

const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || '').replace(/\/+$/, '');

// Expired inventory keeps a small country page from looking empty. It is
// fetched separately and rendered below the active feed, never mixed into the
// active ItemList.
const { data: expiredData } = await useAsyncData(
  `country-expired-${hub.code}`,
  () => $fetch<{ data: any[]; totalCount: number }>(`${apiBase}/api/giveaways/expired`, {
    query: { country: hub.code, limit: 6 },
  }),
);

const expired = computed(() => expiredData.value?.data ?? []);

// FilteredGiveawayPage already emits the BreadcrumbList and the active
// ItemList, so the country component only contributes the FAQ schema.
const { setJsonLd, faqPage } = useStructuredData();
setJsonLd(`ld-country-${hub.slug}`, () => faqPage(hub.faqs));

const titleBase = hub.title.split(' — ')[0].trim();

// Unique per country and per result set: real count, real organizers/lanaci
// present on the page, and a page-number distinction on page > 1.
const metaCustomizer = ({ page, totalCount, giveaways }: { page: number; totalCount: number; giveaways: any[] }) => {
  const countPhrase = totalCount > 0 ? activeCampaignsCountLabel(totalCount) : '';
  const title = page > 1
    ? `${titleBase} — strana ${page}${countPhrase ? `, ${countPhrase}` : ''}`
    : countPhrase
      ? `${titleBase} — ${countPhrase}`
      : `${titleBase} — aktuelne i završene kampanje`;

  const retailerLabels: string[] = [];
  const brandLabels: string[] = [];
  const pushUnique = (list: string[], value?: string | null) => {
    const clean = (value || '').trim();
    if (!clean) return;
    if (list.some(item => item.toLowerCase() === clean.toLowerCase())) return;
    list.push(clean);
  };

  for (const g of giveaways) {
    for (const r of (Array.isArray(g.retailers) ? g.retailers : [])) {
      pushUnique(retailerLabels, getRetailerHub(r)?.label || r);
    }
    pushUnique(brandLabels, g.brand);
  }

  const retailersShown = retailerLabels.slice(0, 4);
  const extraBrands = brandLabels
    .filter(b => !retailersShown.some(r => r.toLowerCase() === b.toLowerCase()))
    .slice(0, Math.max(0, 4 - retailersShown.length));
  const organizers = [...retailersShown, ...extraBrands];

  const lead = totalCount > 0
    ? `Pronađi ${activeGiveawaysCountLabel(totalCount)} u ${hub.locative}`
    : `Pregled nagradnih igara u ${hub.locative} (trenutno nema aktivnih)`;
  const who = organizers.length ? `: ${organizers.join(', ')}` : '';
  const pagePrefix = page > 1 ? `Strana ${page}. ` : '';
  const tail = ' Proveri rokove prijave, nagrade i uslove učešća.';

  return {
    title: truncateAtWord(title, 68),
    description: truncateAtWord(`${pagePrefix}${lead}${who}.${tail}`, 158),
  };
};
</script>

<template>
  <FilteredGiveawayPage
    :page="page"
    :base-path="basePath"
    :canonical-path="canonicalPath"
    :eyebrow="`Država · ${hub.name}`"
    :icon="hub.icon"
    :title="hub.title"
    :heading="hub.heading"
    :description="hub.description"
    :meta-customizer="metaCustomizer"
    :query="{ country: hub.code }"
    :intro="hub.intro"
    :min-indexable-count="4"
    :empty-title="`Trenutno nema aktivnih nagradnih igara u ${hub.locative}`"
    :empty-text="`Kada se pojave nove igre za ${hub.name}, pronaći ćeš ih ovde. U međuvremenu pogledaj sve aktivne nagradne igre.`"
  >
    <template #below>
      <section v-if="expired.length" class="country-section container">
        <div class="country-section-head">
          <h2>Završene nagradne igre u {{ hub.locative }}</h2>
          <p>Prethodne kampanje pomažu da prepoznaš organizatore i ritam igara.</p>
        </div>
        <div class="country-expired-grid">
          <GiveawayCard v-for="item in expired" :key="item.id" :giveaway="item" />
        </div>
      </section>

      <section class="country-section container">
        <div class="country-guide">
          <div>
            <h2>Pre prijave: šta proveriti</h2>
            <ul class="rules-list">
              <li v-for="rule in hub.rules" :key="rule">{{ rule }}</li>
            </ul>
          </div>
          <aside class="guide-brands">
            <h3>Poznati organizatori u {{ hub.locative }}</h3>
            <div class="brand-chips">
              <span v-for="brand in hub.brands" :key="brand">{{ brand }}</span>
            </div>
            <p class="guide-note">
              Spisak je informativan i ne znači da svaki brend trenutno ima aktivnu nagradnu igru.
            </p>
          </aside>
        </div>

        <div class="country-faq">
          <h2>Česta pitanja</h2>
          <details v-for="faq in hub.faqs" :key="faq.question" class="faq-item">
            <summary>{{ faq.question }}</summary>
            <p>{{ faq.answer }}</p>
          </details>
        </div>
      </section>
    </template>
  </FilteredGiveawayPage>
</template>

<style scoped>
.country-section {
  padding-top: 56px;
}

.country-section-head {
  margin-bottom: 26px;
}

.country-section-head h2,
.country-guide h2,
.country-faq h2 {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--heading);
}

.country-section-head p {
  max-width: 640px;
  margin-top: 6px;
  line-height: 1.6;
  color: var(--text-muted);
}

.country-expired-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 26px;
}

.country-guide {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 28px;
  padding: 32px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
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

.country-faq {
  margin-top: 44px;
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
  .country-guide {
    grid-template-columns: 1fr;
  }

  .country-expired-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .country-expired-grid {
    grid-template-columns: 1fr;
  }

  .country-guide {
    padding: 24px;
  }

  .country-section {
    padding-top: 42px;
  }
}
</style>
