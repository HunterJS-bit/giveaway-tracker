<template>
  <div class="admin-container container">
    <div class="admin-header">
      <div class="header-left">
        <h1 class="page-title">{{ isEditing ? 'Izmeni nagradnu igru' : 'Dodaj Nagradnu Igru' }}</h1>
        <p class="subtitle">
          {{ isEditing ? 'Ažuriraj podatke, rokove, nagrade i pravila postojeće nagradne igre.' : 'Kreiraj novu nagradnu igru za bazu.' }}
        </p>
      </div>
      <div class="header-actions">
        <button @click="$router.push('/admin')" class="btn secondary-btn back-btn" type="button">Nazad</button>
      </div>
    </div>

    <div v-if="pageLoading" class="loading-state">
      <div class="spinner"></div>
      <p>Učitavanje podataka...</p>
    </div>

    <div v-else-if="loadError" class="loading-state">
      <p class="error-msg">{{ loadError }}</p>
      <button type="button" @click="$router.push('/admin')" class="btn secondary-btn">Nazad na admin panel</button>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="giveaway-form">
      <p class="form-note">Sva polja su opcionalna — popuni ono što znaš, ostalo se može dopuniti kasnije.</p>

      <div class="form-section">
        <h3>Osnovne Informacije</h3>

        <div class="form-group">
          <label for="title">Naslov</label>
          <input type="text" id="title" v-model="form.title" placeholder="Npr: Osvoji iPhone 15 Pro" />
        </div>

        <div class="form-group brand-picker">
          <label for="brand">Brend</label>
          <input
            type="search"
            id="brand"
            v-model="brandQuery"
            placeholder="Pretraži brend ili upiši novi..."
            autocomplete="off"
            @input="onBrandInput"
            @focus="onBrandFocus"
          />

          <div v-if="brandLoading" class="brand-hint">Pretraga brendova...</div>

          <div v-if="brandOpen && brandQuery && brandOptions.length" class="brand-options">
            <button
              v-for="brand in brandOptions"
              :key="brand.id || brand.name"
              type="button"
              class="brand-option"
              @mousedown.prevent="selectBrand(brand)"
            >
              <span>{{ brand.name }}</span>
              <small>{{ brand.giveawayCount || 0 }} igara</small>
            </button>
          </div>

          <div class="brand-actions">
            <button
              v-if="selectedBrand"
              type="button"
              class="chip-btn selected"
              @click="clearBrand"
            >
              ✓ {{ selectedBrand.name }} · ukloni
            </button>
            <button
              v-else-if="newBrandName"
              type="button"
              class="chip-btn selected"
              @click="clearBrand"
            >
              + Novi brend „{{ newBrandName }}“ · ukloni
            </button>
            <button
              v-else-if="brandQuery.trim()"
              type="button"
              class="chip-btn"
              @click="createBrandFromQuery"
            >
              + Dodaj novi brend „{{ brandQuery.trim() }}“
            </button>
          </div>

          <p class="help-text">
            Izaberi postojeći brend ili upiši novi — novi brend se kreira automatski kada sačuvaš igru.
          </p>
        </div>

        <div class="form-group">
          <label for="category">Kategorija</label>
          <select id="category" v-model="form.category">
            <option value="">Izaberi kategoriju</option>
            <option v-for="cat in categories" :key="cat.slug" :value="cat.slug">{{ cat.name }}</option>
          </select>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="country">Zemlja</label>
            <select id="country" v-model="form.country">
              <option value="RS">Srbija</option>
              <option value="HR">Hrvatska</option>
              <option value="BA">Bosna i Hercegovina</option>
              <option value="ME">Crna Gora</option>
              <option value="MK">Severna Makedonija</option>
            </select>
          </div>
          <div class="form-group">
            <label for="status">Status kampanje</label>
            <select id="status" v-model="form.status">
              <option value="active">Aktivna</option>
              <option value="expired">Završena</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="brandLogoUrl">URL logotipa brenda (opciono)</label>
          <input type="url" id="brandLogoUrl" v-model="form.brandLogoUrl" placeholder="https://..." />
          <p class="help-text">Ako izabereš postojeći brend, njegov logo se zadržava kada ovo polje ostane prazno.</p>
        </div>
      </div>

      <div class="form-section">
        <h3>Slika</h3>

        <div class="form-group">
          <label for="imageUrl">URL Slike</label>
          <input type="url" id="imageUrl" v-model="form.imageUrl" placeholder="https://..." />
          <p class="help-text">Ili uploaduj sliku sa računara:</p>

          <label
            for="imageUpload"
            class="upload-dropzone"
            :class="{ 'is-dragging': isDragging, 'is-uploading': uploadingImage }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
          >
            <input
              id="imageUpload"
              type="file"
              class="upload-input"
              @change="handleImageUpload"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            />
            <template v-if="uploadingImage">
              <div class="spinner small-spinner"></div>
              <span class="upload-text">Upload u toku...</span>
            </template>
            <template v-else>
              <span class="upload-icon" aria-hidden="true">🖼️</span>
              <span class="upload-text">Prevuci sliku ovde ili klikni da izabereš</span>
              <span class="upload-hint">JPG, PNG, WebP, GIF ili AVIF — max 5MB</span>
            </template>
          </label>

          <p v-if="imageUploaded && !uploadingImage" class="success-text">✓ Slika je uspešno uploadovana</p>

          <div v-if="form.imageUrl" class="image-preview">
            <img :src="form.imageUrl" alt="Pregled slike" />
            <span class="preview-caption">Pregled slike</span>
          </div>
        </div>
      </div>

      <div class="form-section">
        <h3>Nagrada</h3>

        <div class="form-group">
          <label for="prize">Nagrade / opis nagrada (može u više redova)</label>
          <textarea
            id="prize"
            v-model="form.prize"
            rows="4"
            placeholder="Npr: 1x iPhone 16 Pro&#10;2x poklon kartica od 50 EUR"
          ></textarea>
          <p class="help-text">Prvi red se koristi kao kratki naziv nagrade u meta opisu. Više nagrada unesi u posebnim redovima.</p>
        </div>

        <div class="form-group">
          <label for="rewards">Nagrade (tagovi)</label>
          <input
            type="text"
            id="rewards"
            v-model="form.rewards"
            placeholder="Npr: iPhone, putovanje, poklon kartica"
          />
          <p class="help-text">Odvoji zapetama. Klikom na tag na stranici nagradne igre prikazuju se sve igre sa tom nagradom.</p>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="prizeValue">Vrednost</label>
            <input type="number" id="prizeValue" v-model="form.prizeValue" min="0" step="0.01" />
          </div>
          <div class="form-group">
            <label for="currency">Valuta</label>
            <select id="currency" v-model="form.currency">
              <option value="RSD">RSD</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>
      </div>

      <div class="form-section">
        <h3>Detalji</h3>

        <div class="form-group">
          <label for="description">Opis</label>
          <TiptapEditor v-model="form.description" />
        </div>

        <div class="form-group">
          <label for="entryUrl">Link za Učešće</label>
          <input type="url" id="entryUrl" v-model="form.entryUrl" placeholder="https://..." />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="platform">Platforma</label>
            <select id="platform" v-model="form.platform">
              <option value="Website">Sajt organizatora</option>
              <option value="Instagram">Instagram</option>
              <option value="Facebook">Facebook</option>
              <option value="TikTok">TikTok</option>
            </select>
          </div>
          <div class="form-group">
            <label for="retailers">Trgovinski lanci</label>
            <input
              type="text"
              id="retailers"
              v-model="form.retailers"
              placeholder="lidl, maxi, idea"
            />
            <p class="help-text">Odvoji zapetama. Koristi se za stranice poput /trgovinski-lanci/lidl.</p>
          </div>
        </div>

        <div class="form-group checkbox-group">
          <label>
            <input type="checkbox" v-model="form.requiresReceipt" />
            Za učešće je potreban fiskalni račun
          </label>
        </div>

        <div class="form-group checkbox-group">
          <label>
            <input type="checkbox" v-model="form.isFree" />
            Učešće je besplatno (bez kupovine)
          </label>
        </div>
      </div>

      <div class="form-section">
        <h3>Kako učestvovati, uslovi i pravila</h3>

        <div class="form-group">
          <label for="entryMechanic">Mehanika učešća (kratak opis)</label>
          <input
            type="text"
            id="entryMechanic"
            v-model="form.entryMechanic"
            placeholder="Npr: Lajk objave, oznaka dva prijatelja u komentaru i praćenje profila"
          />
          <p class="help-text">Prikazuje se u bloku „Način učešća i mehanika“.</p>
        </div>

        <div class="form-group">
          <label for="howToEnter">Kako učestvovati — koraci (svaki korak u novom redu)</label>
          <textarea
            id="howToEnter"
            v-model="form.howToEnter"
            rows="4"
            placeholder="Npr: Zapratite profil organizatora&#10;Lajkujte objavu kampanje&#10;Označite dva prijatelja u komentaru"
          ></textarea>
          <p class="help-text">Ako ostaviš prazno, stranica prikazuje korake prema izabranoj platformi i uslovima učešća.</p>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="ageLimit">Uzrast</label>
            <input type="text" id="ageLimit" v-model="form.ageLimit" placeholder="Npr: 18+" />
            <p class="help-text">Prazno = „Prema zvaničnim pravilima organizatora“.</p>
          </div>
          <div class="form-group">
            <label for="residencyLimit">Teritorija / prebivalište</label>
            <input type="text" id="residencyLimit" v-model="form.residencyLimit" placeholder="Npr: Srbija" />
            <p class="help-text">Prazno = prebivalište prema zemlji kampanje i pravilima.</p>
          </div>
        </div>

        <div class="form-group">
          <label for="winnerAnnouncementInfo">Objava pobednika (kada i gde se objavljuje)</label>
          <textarea
            id="winnerAnnouncementInfo"
            v-model="form.winnerAnnouncementInfo"
            rows="3"
            placeholder="Npr: Dobitnik se objavljuje na Instagram storyju organizatora najkasnije 7 dana od završetka kampanje."
          ></textarea>
        </div>

        <div class="form-group">
          <label for="officialRulesUrl">Link ka zvaničnim pravilima i uslovima</label>
          <input type="url" id="officialRulesUrl" v-model="form.officialRulesUrl" placeholder="https://... (opciono)" />
          <p class="help-text">Ako ostane prazno, dugme za zvanična pravila vodi na link za učešće.</p>
        </div>
      </div>

      <div class="form-section">
        <h3>Datumi</h3>

        <div class="form-row">
          <div class="form-group">
            <label for="startDate">Datum Početka</label>
            <VueDatePicker
              v-model="form.startDate"
              :format="'dd.MM.yyyy HH:mm'"
              :enable-time-picker="true"
              :text-input="true"
              :placeholder="'Izaberi datum početka'"
              class="date-picker"
            />
          </div>
          <div class="form-group">
            <label for="endDate">Datum Završetka</label>
            <VueDatePicker
              v-model="form.endDate"
              :format="'dd.MM.yyyy HH:mm'"
              :enable-time-picker="true"
              :text-input="true"
              :placeholder="'Izaberi datum završetka'"
              class="date-picker"
            />
          </div>
        </div>
        <div class="form-group">
          <label for="lastVerifiedAt">Poslednji put provereno</label>
          <div class="date-input-row">
            <VueDatePicker
              v-model="form.lastVerifiedAt"
              :format="'dd.MM.yyyy'"
              :enable-time-picker="false"
              :text-input="true"
              :placeholder="'Datum provere'"
              class="date-picker"
            />
            <button type="button" class="btn secondary-btn today-btn" @click="setVerifiedToday">Danas</button>
          </div>
          <p class="help-text">Datum poslednje provere kampanje, roka i pravila — prikazuje se na stranici igre.</p>
        </div>
        <p class="help-text">Ako datum početka nije unet kod nove igre, koristi se danas. Ako datum završetka ostane prazan, nagradna igra nema rok.</p>
      </div>

      <div class="form-section">
        <h3>Opcije</h3>
        
        <div class="form-group checkbox-group">
          <label>
            <input type="checkbox" v-model="form.isFeatured" />
            Istaknuto (Featured)
          </label>
        </div>

        <div class="form-group checkbox-group">
          <label>
            <input type="checkbox" v-model="form.isVerified" />
            Verifikovano
          </label>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="winnerName">Dobitnik (opciono)</label>
            <input
              type="text"
              id="winnerName"
              v-model="form.winnerName"
              placeholder="Ime dobitnika ili @profil"
            />
          </div>
          <div class="form-group">
            <label for="winnerAnnouncedAt">Datum objave dobitnika</label>
            <VueDatePicker
              v-model="form.winnerAnnouncedAt"
              :format="'dd.MM.yyyy'"
              :enable-time-picker="false"
              :text-input="true"
              :placeholder="'Izaberi datum'"
              class="date-picker"
            />
          </div>
        </div>
        <p class="help-text">Samo igre sa upisanim imenom dobitnika prikazuju se u arhivi dobitnika (/arhiva-dobitnika).</p>
      </div>

      <div v-if="error" class="error-msg">{{ error }}</div>

      <div class="form-actions">
        <button type="button" @click="$router.push('/admin')" class="btn secondary-btn">Otkaži</button>
        <button type="submit" class="btn primary-btn" :disabled="loading || uploadingImage">
          {{ loading ? 'Čuvanje...' : (isEditing ? 'Sačuvaj izmene' : 'Sačuvaj') }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '~/composables/useAuth';
import { useRuntimeConfig } from '#app';
import { useCategories } from '~/composables/useCategories';
import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';

// Server-side middleware guard
definePageMeta({
  middleware: 'auth'
});

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const config = useRuntimeConfig();
const { categories, fetchCategories } = useCategories();

const editingId = computed(() => {
  const value = route.query.id;
  return typeof value === 'string' && value ? value : '';
});
const isEditing = computed(() => !!editingId.value);

// Never index admin screens, even if a crawler somehow reaches them.
useSeoMeta({
  title: computed(() => isEditing.value ? 'Izmeni nagradnu igru' : 'Dodaj nagradnu igru'),
  robots: 'noindex, nofollow',
});

type DateInputValue = string | Date;

const form = ref<{
  title: string;
  brand: string;
  brandId: string;
  brandLogoUrl: string;
  imageUrl: string;
  description: string;
  prize: string;
  rewards: string;
  prizeValue: number;
  currency: string;
  country: string;
  category: string;
  status: 'active' | 'expired';
  entryUrl: string;
  platform: string;
  retailers: string;
  requiresReceipt: boolean;
  isFree: boolean;
  howToEnter: string;
  entryMechanic: string;
  ageLimit: string;
  residencyLimit: string;
  winnerAnnouncementInfo: string;
  officialRulesUrl: string;
  winnerName: string;
  winnerAnnouncedAt: DateInputValue;
  lastVerifiedAt: DateInputValue;
  startDate: DateInputValue;
  endDate: DateInputValue;
  isFeatured: boolean;
  isVerified: boolean;
}>({
  title: '',
  brand: '',
  brandId: '',
  brandLogoUrl: '',
  imageUrl: '',
  description: '',
  prize: '',
  rewards: '',
  prizeValue: 0,
  currency: 'RSD',
  country: 'RS',
  category: '',
  status: 'active',
  entryUrl: '',
  platform: 'Website',
  retailers: '',
  requiresReceipt: false,
  isFree: true,
  howToEnter: '',
  entryMechanic: '',
  ageLimit: '',
  residencyLimit: '',
  winnerAnnouncementInfo: '',
  officialRulesUrl: '',
  winnerName: '',
  winnerAnnouncedAt: '',
  lastVerifiedAt: '',
  startDate: '',
  endDate: '',
  isFeatured: false,
  isVerified: false,
});

const pageLoading = ref(true);
const loadError = ref('');
const loading = ref(false);
const error = ref('');
const uploadingImage = ref(false);
const imageUploaded = ref(false);
const isDragging = ref(false);

interface BrandOption {
  id: string;
  name: string;
  logoUrl?: string | null;
  giveawayCount?: number;
}

const brandQuery = ref('');
const newBrandName = ref('');
const selectedBrand = ref<BrandOption | null>(null);
const brandOptions = ref<BrandOption[]>([]);
const brandOpen = ref(false);
const brandLoading = ref(false);
let brandSearchTimer: ReturnType<typeof setTimeout> | undefined;
let brandRequestId = 0;

const fetchBrandOptions = async (search = '') => {
  const requestId = ++brandRequestId;
  brandLoading.value = true;

  try {
    const response = await $fetch<{ data?: BrandOption[] }>('/api/brands', {
      baseURL: config.public.apiBase,
      query: { limit: 20, search: search || undefined },
    });
    if (requestId === brandRequestId) brandOptions.value = response?.data || [];
  } catch {
    if (requestId === brandRequestId) brandOptions.value = [];
  } finally {
    if (requestId === brandRequestId) brandLoading.value = false;
  }
};

const onBrandInput = () => {
  selectedBrand.value = null;
  newBrandName.value = '';
  form.value.brandId = '';
  form.value.brand = brandQuery.value;
  brandOpen.value = true;

  if (brandSearchTimer) clearTimeout(brandSearchTimer);
  brandSearchTimer = setTimeout(() => {
    void fetchBrandOptions(brandQuery.value.trim());
  }, 180);
};

const onBrandFocus = () => {
  brandOpen.value = true;
  if (!brandOptions.value.length) void fetchBrandOptions(brandQuery.value.trim());
};

const selectBrand = (brand: BrandOption) => {
  selectedBrand.value = brand;
  newBrandName.value = '';
  brandQuery.value = brand.name;
  form.value.brand = brand.name;
  form.value.brandId = brand.id;
  brandOpen.value = false;
  brandOptions.value = [];
  if (brandSearchTimer) clearTimeout(brandSearchTimer);
};

const createBrandFromQuery = () => {
  const name = brandQuery.value.trim();
  if (!name) return;

  selectedBrand.value = null;
  newBrandName.value = name;
  form.value.brand = name;
  form.value.brandId = '';
  brandOpen.value = false;
};

const clearBrand = () => {
  selectedBrand.value = null;
  newBrandName.value = '';
  brandQuery.value = '';
  brandOptions.value = [];
  brandOpen.value = false;
  form.value.brand = '';
  form.value.brandId = '';
  if (brandSearchTimer) clearTimeout(brandSearchTimer);
};

onBeforeUnmount(() => {
  if (brandSearchTimer) clearTimeout(brandSearchTimer);
});

const toIso = (val: unknown): string => {
  if (!val) return '';
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString();
  const str = String(val).trim();
  if (!str) return '';
  const m = str.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || 0), Number(m[5] || 0));
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
};

const fromIso = (val?: string | null): DateInputValue => {
  if (!val) return '';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d;
};

const setVerifiedToday = () => {
  form.value.lastVerifiedAt = new Date();
};

const populateForm = (g: any) => {
  const rawCategory = String(g.category || '');
  const matchedCategory = categories.value.find(c =>
    c.slug.toLowerCase() === rawCategory.toLowerCase()
    || c.name.toLowerCase() === rawCategory.toLowerCase(),
  );

  form.value = {
    title: g.title || '',
    brand: g.brand || '',
    brandId: g.brandId || '',
    brandLogoUrl: g.brandLogoUrl || '',
    imageUrl: g.imageUrl || '',
    description: g.description || '',
    prize: g.prize || '',
    rewards: Array.isArray(g.rewards)
      ? g.rewards.map((r: any) => (typeof r === 'string' ? r : r?.name)).filter(Boolean).join(', ')
      : '',
    prizeValue: Number(g.prizeValue || 0),
    currency: g.currency || 'RSD',
    country: g.country || 'RS',
    category: matchedCategory?.slug || rawCategory,
    status: g.status === 'expired' ? 'expired' : 'active',
    entryUrl: g.entryUrl || '',
    platform: g.platform || 'Website',
    retailers: Array.isArray(g.retailers) ? g.retailers.join(', ') : (g.retailers || ''),
    requiresReceipt: Boolean(g.requiresReceipt),
    isFree: Boolean(g.isFree),
    howToEnter: g.howToEnter || '',
    entryMechanic: g.entryMechanic || '',
    ageLimit: g.ageLimit || '',
    residencyLimit: g.residencyLimit || '',
    winnerAnnouncementInfo: g.winnerAnnouncementInfo || '',
    officialRulesUrl: g.officialRulesUrl || '',
    winnerName: g.winnerName || '',
    winnerAnnouncedAt: fromIso(g.winnerAnnouncedAt),
    lastVerifiedAt: fromIso(g.lastVerifiedAt),
    startDate: fromIso(g.startDate),
    endDate: fromIso(g.endDate),
    isFeatured: Boolean(g.isFeatured),
    isVerified: Boolean(g.isVerified),
  };

  brandQuery.value = g.brand || '';
  brandOpen.value = false;
  brandOptions.value = [];
  newBrandName.value = '';
  selectedBrand.value = g.brandId
    ? { id: g.brandId, name: g.brand || '', logoUrl: g.brandLogoUrl || null }
    : null;
  if (!g.brandId && g.brand) newBrandName.value = g.brand;
};

const fetchGiveaway = async () => {
  pageLoading.value = true;
  loadError.value = '';
  error.value = '';
  try {
    const g = await $fetch<Record<string, any>>(`/api/admin/giveaways/${encodeURIComponent(editingId.value)}`, {
      baseURL: config.public.apiBase,
      credentials: 'include',
    });
    if (!g?.id) throw new Error('Nagradna igra nije pronađena');
    populateForm(g);
  } catch (err: any) {
    loadError.value = err?.data?.error || 'Nije moguće učitati nagradnu igru za izmenu.';
  } finally {
    pageLoading.value = false;
  }
};

onMounted(async () => {
  // Ensure auth status is checked
  await auth.checkAuthStatus();

  // Verify admin role first — do not fetch admin data for non-admins.
  if (!auth.isAdmin.value) {
    await router.push('/');
    return;
  }

  // Fetch categories and the brand list for the picker
  await Promise.all([
    fetchCategories(),
    fetchBrandOptions(),
  ]);

  if (isEditing.value) {
    await fetchGiveaway();
  } else {
    pageLoading.value = false;
  }
});

watch(editingId, (next, prev) => {
  if (next === prev) return;
  if (next) {
    void fetchGiveaway();
  } else {
    loadError.value = '';
    pageLoading.value = false;
  }
});

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB (must match backend multer limit)
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

const handleDrop = (event: DragEvent) => {
  isDragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;

  const input = document.getElementById('imageUpload') as HTMLInputElement | null;
  if (input) {
    // Sync the dropped file into the input so it stays consistent
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
  }

  uploadFile(file);
};

const handleImageUpload = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  await uploadFile(file);
};

const uploadFile = async (file: File) => {
  error.value = '';
  imageUploaded.value = false;

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    error.value = 'Nepodržan tip slike. Koristite JPG, PNG, WebP, GIF ili AVIF.';
    return;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    error.value = 'Slika je prevelika. Maksimalna veličina je 5MB.';
    return;
  }

  uploadingImage.value = true;

  try {
    const formData = new FormData();
    formData.append('image', file);

    const response = await $fetch<{ url: string }>('/api/upload', {
      baseURL: config.public.apiBase,
      method: 'POST',
      body: formData,
      credentials: 'include'
    });

    form.value.imageUrl = response.url;
    imageUploaded.value = true;
  } catch (err: any) {
    error.value = err.data?.error || 'Greška pri uploadu slike';
  } finally {
    uploadingImage.value = false;

    // Allow picking the same file again after an error
    const input = document.getElementById('imageUpload') as HTMLInputElement | null;
    if (input) input.value = '';
  }
};

const handleSubmit = async () => {
  loading.value = true;
  error.value = '';

  try {
    // Resolve typed/selected values before submit (brand picker state lives in refs).
    const brandValue = (brandQuery.value || form.value.brand || '').trim();
    const payload: Record<string, any> = {
      title: form.value.title || '',
      brand: brandValue,
      brandId: selectedBrand.value ? selectedBrand.value.id : (form.value.brandId || ''),
      brandLogoUrl: form.value.brandLogoUrl || '',
      imageUrl: form.value.imageUrl || '',
      description: form.value.description || '',
      prize: form.value.prize || '',
      rewards: form.value.rewards || '',
      prizeValue: Number(form.value.prizeValue || 0),
      currency: form.value.currency || 'RSD',
      country: form.value.country || 'RS',
      category: form.value.category || '',
      entryUrl: form.value.entryUrl || '',
      platform: form.value.platform || 'Website',
      retailers: form.value.retailers || '',
      requiresReceipt: !!form.value.requiresReceipt,
      isFree: !!form.value.isFree,
      isFeatured: !!form.value.isFeatured,
      isVerified: !!form.value.isVerified,
      status: form.value.status || 'active',
      howToEnter: form.value.howToEnter || '',
      entryMechanic: form.value.entryMechanic || '',
      ageLimit: form.value.ageLimit || '',
      residencyLimit: form.value.residencyLimit || '',
      winnerAnnouncementInfo: form.value.winnerAnnouncementInfo || '',
      officialRulesUrl: form.value.officialRulesUrl || '',
      winnerName: form.value.winnerName || '',
      // Empty string tells PUT to clear the date (hasOwnProperty check on backend).
      endDate: toIso(form.value.endDate) || '',
      winnerAnnouncedAt: toIso(form.value.winnerAnnouncedAt) || '',
    };

    const startIso = toIso(form.value.startDate);
    if (startIso) payload.startDate = startIso;

    const verifiedIso = toIso(form.value.lastVerifiedAt);
    if (verifiedIso) payload.lastVerifiedAt = verifiedIso;

    await $fetch(isEditing.value ? `/api/admin/giveaways/${encodeURIComponent(editingId.value)}` : '/api/admin/giveaways', {
      baseURL: config.public.apiBase,
      method: isEditing.value ? 'PUT' : 'POST',
      body: payload,
      credentials: 'include'
    });

    await router.push('/admin');
  } catch (err: any) {
    error.value = err.data?.error || 'Greška pri čuvanju';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.admin-container {
  padding: 2rem 0;
  min-height: calc(100vh - 200px);
}

.date-picker {
  width: 100%;
}

:deep(.dp__main) {
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  font-family: var(--font-body, system-ui, sans-serif);
}

:deep(.dp__input) {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-color, #333);
  background: var(--surface-color, #fff);
  transition: border-color 0.2s ease;
}

:deep(.dp__input:focus) {
  outline: none;
  border-color: var(--primary-color, #6366f1);
}

.admin-header {
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--border-color, #eaeaea);
  padding-bottom: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.header-left {
  flex: 1;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.page-title {
  font-size: 2rem;
  color: var(--text-color);
  margin-bottom: 0.5rem;
}

.subtitle {
  color: var(--text-muted);
}

.back-btn {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.loading-state {
  text-align: center;
  padding: 4rem 2rem;
  background: var(--surface-color, #fff);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.03);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid var(--border-color, #eaeaea);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.giveaway-form {
  background: var(--surface-color, #fff);
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.03);
  max-width: 800px;
  margin: 0 auto;
}

.form-note {
  font-size: 0.9rem;
  color: var(--text-muted);
  background: rgba(111, 66, 193, 0.06);
  border: 1px solid rgba(111, 66, 193, 0.15);
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
}

.form-section {
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--border-color, #eaeaea);
}

.form-section:last-child {
  border-bottom: none;
}

.form-section h3 {
  font-size: 1.2rem;
  margin-bottom: 1rem;
  color: var(--text-color);
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-group label {
  display: block;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: var(--text-color);
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  font-family: inherit;
  transition: all 0.2s ease;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(111, 66, 193, 0.1);
}

.form-group textarea {
  resize: vertical;
  line-height: 1.5;
}

.date-input-row {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.date-input-row .date-picker {
  flex: 1;
}

.today-btn {
  flex-shrink: 0;
  white-space: nowrap;
}

.help-text {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-top: 0.5rem;
}

.brand-picker {
  position: relative;
}

.brand-hint {
  margin-top: 0.4rem;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.brand-options {
  position: absolute;
  z-index: 20;
  top: 100%;
  left: 0;
  right: 0;
  max-height: 220px;
  overflow-y: auto;
  padding: 0.35rem;
  background: var(--surface-color, #fff);
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12);
}

.brand-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
  padding: 0.6rem 0.7rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-color);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.brand-option:hover,
.brand-option:focus {
  background: rgba(111, 66, 193, 0.08);
  outline: none;
}

.brand-option small {
  color: var(--text-muted);
  white-space: nowrap;
}

.brand-actions {
  margin-top: 0.6rem;
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.7rem;
  border: 1px dashed rgba(111, 66, 193, 0.45);
  border-radius: 999px;
  background: rgba(111, 66, 193, 0.06);
  color: var(--primary-color);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.chip-btn.selected {
  border-style: solid;
  background: rgba(111, 66, 193, 0.12);
}

.upload-dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 2rem 1rem;
  margin-top: 0.5rem;
  border: 2px dashed var(--border-color, #eaeaea);
  border-radius: 12px;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.upload-dropzone:hover,
.upload-dropzone.is-dragging {
  border-color: var(--primary-color);
  background-color: rgba(111, 66, 193, 0.05);
}

.upload-dropzone.is-uploading {
  cursor: progress;
  border-color: var(--primary-color);
}

.upload-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.upload-icon {
  font-size: 1.8rem;
}

.upload-text {
  font-weight: 500;
  color: var(--text-color);
}

.upload-hint {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.small-spinner {
  width: 28px;
  height: 28px;
  border-width: 3px;
  margin-bottom: 0;
}

.success-text {
  font-size: 0.85rem;
  color: #10b981;
  margin-top: 0.5rem;
}

.image-preview {
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.image-preview img {
  width: 100%;
  max-height: 260px;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--border-color, #eaeaea);
}

.preview-caption {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.uploading-text {
  font-size: 0.85rem;
  color: var(--primary-color);
  margin-top: 0.5rem;
}

.checkbox-group label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.checkbox-group input[type="checkbox"] {
  width: auto;
}

.error-msg {
  color: #dc3545;
  font-size: 0.9rem;
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: #fee;
  border-radius: 8px;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.primary-btn {
  background: var(--primary-color);
  color: white;
}

.primary-btn:hover:not(:disabled) {
  background: var(--primary-hover);
}

.primary-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.secondary-btn {
  background: var(--border-color, #eaeaea);
  color: var(--text-color);
}

.secondary-btn:hover {
  background: #d0d0d0;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .btn {
    width: 100%;
  }
}
</style>
