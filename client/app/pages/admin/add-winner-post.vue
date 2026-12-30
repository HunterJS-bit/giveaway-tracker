<template>
  <div class="admin-container container">
    <div class="admin-header">
      <div class="header-left">
        <h1 class="page-title">{{ isEditing ? 'Uredi objavu dobitnika' : 'Dodaj objavu dobitnika' }}</h1>
        <p class="subtitle">
          {{ isEditing ? 'Izmeni naslov, tekst objave i linkove.' : 'Kreiraj novu objavu o dobitnicima za /dobitnici.' }}
        </p>
      </div>
      <div class="header-actions">
        <button type="button" @click="$router.push('/admin')" class="btn secondary-btn">Nazad</button>
      </div>
    </div>

    <div v-if="pageLoading" class="loading-state">
      <div class="spinner"></div>
      <p>Učitavanje...</p>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="winner-form">
      <div class="form-section">
        <h3>Informacije o objavi</h3>

        <div class="form-group">
          <label for="title">Naslov objave *</label>
          <input
            id="title"
            v-model="form.title"
            type="text"
            maxlength="200"
            placeholder="Npr: Dobitnici prazničnog giveaway-a"
            required
          />
          <p class="help-text">U tekst objave unesi sve dobitnike i njihove nagrade — jedna osoba ili više njih.</p>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="createdAt">Datum kreiranja</label>
            <input id="createdAt" v-model="form.createdAt" type="datetime-local" />
            <p class="help-text">Ako ostane prazno, koristi se trenutni datum i vreme.</p>
          </div>

          <div class="form-group checkbox-group">
            <label class="checkbox-label">
              <input v-model="form.published" type="checkbox" />
              <span>Objava je vidljiva na sajtu</span>
            </label>
            <p class="help-text">Isključeno znači da je objava sačuvana kao skica.</p>
          </div>
        </div>

        <div class="form-group">
          <label for="giveawayUrl">Link ka nagradnoj igri na sajtu (opciono)</label>
          <input
            id="giveawayUrl"
            v-model="form.giveawayUrl"
            type="text"
            maxlength="500"
            placeholder="https://svenagradneigre.rs/nagradne-igre/... ili /nagradne-igre/..."
          />
          <p class="help-text">Link do nagradne igre na našem sajtu.</p>
        </div>

        <div class="form-group">
          <label for="announcementUrl">Link ka originalnoj objavi sa dobitnicima (opciono)</label>
          <input
            id="announcementUrl"
            v-model="form.announcementUrl"
            type="text"
            maxlength="500"
            placeholder="https://www.instagram.com/p/..."
          />
          <p class="help-text">Link do posta (npr. Instagram, Facebook) u kome su objavljeni dobitnici.</p>
        </div>
      </div>

      <div class="form-section">
        <h3>Tekst objave *</h3>
        <TiptapEditor v-model="form.body" />
      </div>

      <p v-if="error" class="error-message">{{ error }}</p>

      <div class="form-actions">
        <button type="button" class="btn secondary-btn" @click="$router.push('/admin')">Otkaži</button>
        <button type="submit" class="btn primary-btn" :disabled="saving">
          {{ saving ? 'Čuvanje...' : (isEditing ? 'Sačuvaj izmene' : 'Objavi dobitnika') }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { useAuth } from '~/composables/useAuth';
import { safeWinnerLink } from '~/utils/winnerPosts';

definePageMeta({
  middleware: 'auth',
});

useSeoMeta({
  title: 'Objava dobitnika — Admin',
  robots: 'noindex, nofollow',
});

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const config = useRuntimeConfig();

const editingId = computed(() => {
  const value = route.query.id;
  return typeof value === 'string' && value ? value : '';
});
const isEditing = computed(() => !!editingId.value);

const form = ref({
  title: '',
  body: '',
  giveawayUrl: '',
  announcementUrl: '',
  createdAt: '',
  published: true,
});

const pageLoading = ref(true);
const saving = ref(false);
const error = ref('');

const toDateTimeInput = (value?: string | Date): string => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const fetchPost = async () => {
  try {
    const post = await $fetch<{
      title: string;
      body: string;
      giveawayUrl?: string | null;
      announcementUrl?: string | null;
      createdAt: string;
      published: boolean;
    }>(`/api/admin/winner-posts/${encodeURIComponent(editingId.value)}`, {
      baseURL: config.public.apiBase,
      credentials: 'include',
    });

    form.value = {
      title: post.title,
      body: post.body,
      giveawayUrl: post.giveawayUrl || '',
      announcementUrl: post.announcementUrl || '',
      createdAt: toDateTimeInput(post.createdAt),
      published: post.published,
    };
  } catch (err: any) {
    error.value = err.data?.error || 'Greška pri učitavanju objave dobitnika';
  }
};

onMounted(async () => {
  await auth.checkAuthStatus();

  if (!auth.isAdmin.value) {
    await router.push('/');
    return;
  }

  if (isEditing.value) await fetchPost();
  pageLoading.value = false;
});

const plainText = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const handleSubmit = async () => {
  error.value = '';
  const title = form.value.title.trim();
  const body = form.value.body.trim();
  const giveawayUrl = form.value.giveawayUrl.trim();
  const announcementUrl = form.value.announcementUrl.trim();

  if (!title || !plainText(body)) {
    error.value = 'Naslov i tekst objave su obavezni.';
    return;
  }

  if (giveawayUrl && !safeWinnerLink(giveawayUrl)) {
    error.value = 'Link ka nagradnoj igri mora biti http(s) URL ili interni put koji počinje sa /.';
    return;
  }

  if (announcementUrl && !safeWinnerLink(announcementUrl)) {
    error.value = 'Link ka originalnoj objavi mora biti http(s) URL ili interni put koji počinje sa /.';
    return;
  }

  saving.value = true;

  try {
    const payload: Record<string, unknown> = {
      title,
      body,
      giveawayUrl,
      announcementUrl,
      published: form.value.published,
    };
    if (form.value.createdAt) {
      payload.createdAt = new Date(form.value.createdAt).toISOString();
    }

    await $fetch(isEditing.value ? `/api/admin/winner-posts/${encodeURIComponent(editingId.value)}` : '/api/admin/winner-posts', {
      baseURL: config.public.apiBase,
      method: isEditing.value ? 'PUT' : 'POST',
      body: payload,
      credentials: 'include',
    });

    await router.push('/admin');
  } catch (err: any) {
    error.value = err.data?.error || 'Greška pri čuvanju objave dobitnika';
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped>
.admin-container {
  padding: 2rem 0;
  min-height: calc(100vh - 200px);
}

.admin-header {
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--border-color, var(--border));
  padding-bottom: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.page-title {
  margin: 0 0 0.4rem;
  font-size: 2rem;
  color: var(--text-color, var(--heading));
}

.subtitle {
  margin: 0;
  color: var(--text-muted);
}

.header-actions,
.form-actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.winner-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-section {
  padding: 1.5rem;
  background: var(--surface-color, var(--surface));
  border: 1px solid var(--border-color, var(--border));
  border-radius: 12px;
}

.form-section h3 {
  margin: 0 0 1.25rem;
  font-size: 1.1rem;
  color: var(--text-color, var(--heading));
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.form-group + .form-group {
  margin-top: 1rem;
}

.form-row .form-group + .form-group {
  margin-top: 0;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-color, var(--heading));
}

.form-group input[type='text'],
.form-group input[type='datetime-local'] {
  width: 100%;
  padding: 0.75rem 0.85rem;
  border: 1px solid var(--border-color, var(--border));
  border-radius: 8px;
  font: inherit;
  font-size: 0.95rem;
  color: var(--text-color, var(--text));
  background: var(--surface-color, var(--surface));
}

.help-text {
  margin: 0;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.checkbox-group {
  justify-content: flex-start;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.btn {
  padding: 0.6rem 1.1rem;
  font-size: 0.9rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}

.primary-btn {
  background: var(--primary);
  color: #fff;
  border: none;
}

.secondary-btn {
  background: transparent;
  color: var(--text-color, var(--text));
  border: 1px solid var(--border-color, var(--border));
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.error-message {
  margin: 0;
  padding: 0.85rem 1rem;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
  font-size: 0.9rem;
}

.loading-state {
  padding: 4rem 2rem;
  text-align: center;
  color: var(--text-muted);
}

.spinner {
  width: 38px;
  height: 38px;
  margin: 0 auto 1rem;
  border: 4px solid var(--border-color, var(--border));
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 700px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
