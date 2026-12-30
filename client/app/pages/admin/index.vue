<template>
  <div class="admin-container container">
    <div class="admin-header">
      <div class="header-left">
        <h1 class="page-title">Admin Dashboard</h1>
        <p class="subtitle">Review and manage pending giveaway submissions.</p>
      </div>
      <div class="header-actions">
        <NuxtLink to="/admin/add-giveaway" class="btn primary-btn add-btn">Dodaj Nagradnu Igru</NuxtLink>
        <NuxtLink to="/admin/add-blog-post" class="btn secondary-btn add-btn">Dodaj Blog Objavu</NuxtLink>
        <NuxtLink to="/admin/add-winner-post" class="btn secondary-btn add-btn">Dodaj Dobitnika</NuxtLink>
        <button @click="handleLogout" class="btn secondary-btn logout-btn">Odjavi se</button>
      </div>
    </div>

    <template v-if="loading">
      <div class="loading-state">
        <div class="spinner"></div>
        <p>Loading pending submissions...</p>
      </div>
    </template>

    <template v-else>
      <div v-if="error" class="error-state">
        <p>{{ error }}</p>
        <button @click="fetchSubmissions" class="btn primary-btn">Retry</button>
      </div>

      <div v-else-if="submissions.length === 0" class="empty-state">
        <p>No pending submissions to review. 🎉</p>
      </div>

      <div v-else class="submissions-list">
        <div v-for="sub in submissions" :key="sub.id" class="submission-card">
          <div class="submission-info">
            <span class="url-label">Submitted URL:</span>
            <a :href="sub.url" target="_blank" rel="noopener noreferrer" class="url-link">{{ sub.url }}</a>
            <span class="date">{{ new Date(sub.createdAt).toLocaleString() }}</span>
          </div>

          <div class="submission-actions">
            <button @click="approveSubmission(sub.id)" class="btn approve-btn" :disabled="sub.processing">
              {{ sub.processing ? '...' : 'Approve' }}
            </button>
            <button @click="rejectSubmission(sub.id)" class="btn reject-btn" :disabled="sub.processing">
              {{ sub.processing ? '...' : 'Reject' }}
            </button>
          </div>
        </div>
      </div>

      <section id="giveaway-admin-section" class="blog-admin-section">
        <div class="blog-section-head">
          <div>
            <h2>Nagradne igre</h2>
            <p>Upravljaj svim nagradnim igrama (aktivne i završene) — uredi podatke ili obriši test kampanje.</p>
          </div>
          <NuxtLink to="/admin/add-giveaway" class="btn primary-btn">Nova nagradna igra</NuxtLink>
        </div>

        <div class="giveaway-filters">
          <input
            v-model="giveawaySearch"
            type="search"
            class="giveaway-search-input"
            placeholder="Pretraži po naslovu ili brendu..."
            aria-label="Pretraga nagradnih igara"
          />
          <select v-model="giveawayStatusFilter" class="giveaway-status-select" aria-label="Filter po statusu">
            <option value="">Svi statusi</option>
            <option value="active">Aktivne</option>
            <option value="expired">Završene</option>
          </select>
          <button type="button" class="btn secondary-btn" :disabled="giveawaysLoading" @click="fetchGiveaways">
            {{ giveawaysLoading ? 'Učitavanje...' : 'Učitaj' }}
          </button>
          <span v-if="!giveawaysLoading" class="giveaway-total">Ukupno: {{ giveawayTotalCount }}</span>
        </div>

        <p v-if="giveawayError" class="blog-error">{{ giveawayError }}</p>

        <div v-else-if="giveawaysLoading && !giveaways.length" class="blog-empty">
          Učitavanje nagradnih igara...
        </div>

        <div v-else-if="!giveaways.length" class="blog-empty">
          Nema nagradnih igara za zadatu pretragu.
        </div>

        <div v-else class="blog-posts-list">
          <div v-for="g in giveaways" :key="g.id" class="blog-post-row giveaway-admin-row">
            <div class="blog-post-info">
              <NuxtLink :to="`/nagradne-igre/${g.slug || g.id}`" class="blog-post-title" target="_blank" rel="noopener">
                {{ g.title }}
              </NuxtLink>
              <span class="date">
                {{ g.brand || 'Bez brenda' }} · {{ g.category || 'bez kategorije' }} ·
                {{ g.status === 'active' ? 'Aktivna' : 'Završena' }} ·
                rok: {{ g.endDate ? formatDate(g.endDate) : 'bez roka' }}
              </span>
            </div>
            <div class="blog-post-actions">
              <NuxtLink :to="`/admin/add-giveaway?id=${g.id}`" class="btn edit-btn">Uredi</NuxtLink>
              <button @click="deleteGiveaway(g)" class="btn reject-btn" :disabled="g.processing">
                {{ g.processing ? 'Brisanje...' : 'Obriši' }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="blog-admin-section">
        <div class="blog-section-head">
          <div>
            <h2>Blog objave</h2>
            <p>Upravljaj objavama prikazanim na blogu.</p>
          </div>
          <NuxtLink to="/admin/add-blog-post" class="btn primary-btn">Nova objava</NuxtLink>
        </div>

        <p v-if="blogError" class="blog-error">{{ blogError }}</p>

        <div v-else-if="!blogPosts.length" class="blog-empty">
          Još nema blog objava. Dodajte prvu objavu pomoću dugmeta iznad.
        </div>

        <div v-else class="blog-posts-list">
          <div v-for="post in blogPosts" :key="post.id" class="blog-post-row">
            <div class="blog-post-info">
              <NuxtLink :to="`/blog/${post.slug}`" class="blog-post-title">{{ post.title }}</NuxtLink>
              <span class="date">
                {{ formatDate(post.createdAt) }} · {{ post.published ? 'Objavljeno' : 'Skica' }}
              </span>
            </div>
            <div class="blog-post-actions">
              <NuxtLink :to="`/admin/add-blog-post?id=${post.id}`" class="btn edit-btn">Uredi</NuxtLink>
              <button @click="deletePost(post)" class="btn reject-btn" :disabled="post.processing">Obriši</button>
            </div>
          </div>
        </div>
      </section>

      <section class="blog-admin-section">
        <div class="blog-section-head">
          <div>
            <h2>Objave dobitnika</h2>
            <p>Upravljaj objavama prikazanim na stranici /dobitnici.</p>
          </div>
          <NuxtLink to="/admin/add-winner-post" class="btn primary-btn">Nova objava dobitnika</NuxtLink>
        </div>

        <p v-if="winnerPostError" class="blog-error">{{ winnerPostError }}</p>

        <div v-else-if="!winnerPosts.length" class="blog-empty">
          Još nema objava dobitnika. Dodajte prvu objavu pomoću dugmeta iznad.
        </div>

        <div v-else class="blog-posts-list">
          <div v-for="post in winnerPosts" :key="post.id" class="blog-post-row">
            <div class="blog-post-info">
              <NuxtLink :to="`/dobitnici/${post.slug}`" class="blog-post-title">
                {{ post.title }}
              </NuxtLink>
              <span class="date">
                {{ formatDate(post.createdAt) }} · {{ post.published ? 'Objavljeno' : 'Skica' }}
              </span>
            </div>
            <div class="blog-post-actions">
              <NuxtLink :to="`/admin/add-winner-post?id=${post.id}`" class="btn edit-btn">Uredi</NuxtLink>
              <button @click="deleteWinnerPost(post)" class="btn reject-btn" :disabled="post.processing">Obriši</button>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '~/composables/useAuth';
import { useRuntimeConfig } from '#app';

// Server-side middleware guard
definePageMeta({
  middleware: 'auth'
});

// Never index admin screens, even if a crawler somehow reaches them.
useSeoMeta({
  title: 'Admin Dashboard',
  robots: 'noindex, nofollow',
});

interface Submission {
  id: string;
  url: string;
  status: string;
  createdAt: string;
  processing?: boolean;
}

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  createdAt: string;
  processing?: boolean;
}

interface WinnerPost {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  createdAt: string;
  processing?: boolean;
}

interface AdminGiveaway {
  id: string;
  slug?: string | null;
  title: string;
  brand?: string | null;
  category?: string | null;
  status: string;
  endDate?: string | null;
  createdAt?: string;
  processing?: boolean;
}

const submissions = ref<Submission[]>([]);
const blogPosts = ref<BlogPost[]>([]);
const winnerPosts = ref<WinnerPost[]>([]);
const giveaways = ref<AdminGiveaway[]>([]);
const giveawayTotalCount = ref(0);
const giveawaySearch = ref('');
const giveawayStatusFilter = ref('');
const giveawaysLoading = ref(false);
const giveawayError = ref('');
const loading = ref(true);
const error = ref('');
const blogError = ref('');
const winnerPostError = ref('');

const auth = useAuth();
const router = useRouter();
const config = useRuntimeConfig();

let giveawaySearchTimer: ReturnType<typeof setTimeout> | undefined;

onMounted(async () => {
  await Promise.all([fetchSubmissions(), fetchBlogPosts(), fetchWinnerPosts(), fetchGiveaways()]);
});

onBeforeUnmount(() => {
  if (giveawaySearchTimer) clearTimeout(giveawaySearchTimer);
});

watch([giveawaySearch, giveawayStatusFilter], () => {
  if (giveawaySearchTimer) clearTimeout(giveawaySearchTimer);
  giveawaySearchTimer = setTimeout(() => {
    void fetchGiveaways();
  }, 300);
});

const fetchSubmissions = async () => {
  loading.value = true;
  error.value = '';
  try {
    const data = await $fetch<Submission[]>('/api/admin/submissions', {
      baseURL: config.public.apiBase,
      credentials: 'include'
    });
    submissions.value = data || [];
  } catch (err: any) {
    if (err.response?.status === 403 || err.response?.status === 401) {
      router.replace('/');
    }
    error.value = 'Failed to load submissions. Ensure you have admin privileges.';
  } finally {
    loading.value = false;
  }
};

const formatDate = (value: string) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'nepoznato';
  return new Intl.DateTimeFormat('sr-Latn-RS', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Belgrade',
  }).format(d);
};

const fetchGiveaways = async () => {
  giveawaysLoading.value = true;
  giveawayError.value = '';
  try {
    const data = await $fetch<{ data: AdminGiveaway[]; totalCount: number }>('/api/admin/giveaways', {
      baseURL: config.public.apiBase,
      credentials: 'include',
      query: {
        search: giveawaySearch.value.trim() || undefined,
        status: giveawayStatusFilter.value || undefined,
        limit: 100,
      },
    });
    giveaways.value = data?.data || [];
    giveawayTotalCount.value = data?.totalCount ?? giveaways.value.length;
  } catch (err: any) {
    if (err.response?.status === 403 || err.response?.status === 401) {
      router.replace('/');
      return;
    }
    giveawayError.value = err?.data?.error || 'Učitavanje nagradnih igara nije uspelo. Proveri admin privilegije.';
  } finally {
    giveawaysLoading.value = false;
  }
};

const deleteGiveaway = async (g: AdminGiveaway) => {
  if (!window.confirm(`Obrisati nagradnu igru „${g.title}“? Ova radnja je trajna.`)) return;

  g.processing = true;
  giveawayError.value = '';
  try {
    await $fetch(`/api/admin/giveaways/${encodeURIComponent(g.id)}`, {
      baseURL: config.public.apiBase,
      method: 'DELETE',
      credentials: 'include',
    });
    giveaways.value = giveaways.value.filter(item => item.id !== g.id);
    giveawayTotalCount.value = Math.max(0, giveawayTotalCount.value - 1);
  } catch (err: any) {
    giveawayError.value = err?.data?.error || `Brisanje nagradne igre „${g.title}“ nije uspelo.`;
    g.processing = false;
  }
};

const fetchBlogPosts = async () => {
  blogError.value = '';
  try {
    const data = await $fetch<BlogPost[]>('/api/admin/blog-posts', {
      baseURL: config.public.apiBase,
      credentials: 'include',
    });
    blogPosts.value = data || [];
  } catch {
    blogError.value = 'Failed to load blog posts. Ensure you have admin privileges.';
  }
};

const deletePost = async (post: BlogPost) => {
  if (!window.confirm(`Obrisati objavu „${post.title}“?`)) return;

  post.processing = true;
  try {
    await $fetch(`/api/admin/blog-posts/${post.id}`, {
      baseURL: config.public.apiBase,
      method: 'DELETE',
      credentials: 'include',
    });
    blogPosts.value = blogPosts.value.filter(item => item.id !== post.id);
  } catch {
    blogError.value = 'Brisanje objave nije uspelo.';
    post.processing = false;
  }
};

const fetchWinnerPosts = async () => {
  winnerPostError.value = '';
  try {
    const data = await $fetch<WinnerPost[]>('/api/admin/winner-posts', {
      baseURL: config.public.apiBase,
      credentials: 'include',
    });
    winnerPosts.value = data || [];
  } catch {
    winnerPostError.value = 'Failed to load winner posts. Ensure you have admin privileges.';
  }
};

const deleteWinnerPost = async (post: WinnerPost) => {
  if (!window.confirm(`Obrisati objavu dobitnika „${post.title}“?`)) return;

  post.processing = true;
  try {
    await $fetch(`/api/admin/winner-posts/${post.id}`, {
      baseURL: config.public.apiBase,
      method: 'DELETE',
      credentials: 'include',
    });
    winnerPosts.value = winnerPosts.value.filter(item => item.id !== post.id);
  } catch {
    winnerPostError.value = 'Brisanje objave dobitnika nije uspelo.';
    post.processing = false;
  }
};

const handleAction = async (id: string, action: 'approve' | 'reject') => {
  const subIndex = submissions.value.findIndex(s => s.id === id);
  if (subIndex === -1) return;
  
  submissions.value[subIndex].processing = true;
  
  try {
    await $fetch(`/api/admin/submissions/${id}/${action}`, {
      baseURL: config.public.apiBase,
      method: 'POST',
      credentials: 'include'
    });
    
    // Remove from list
    submissions.value.splice(subIndex, 1);
  } catch (err) {
    alert(`Failed to ${action} submission.`);
    submissions.value[subIndex].processing = false;
  }
};

const approveSubmission = (id: string) => handleAction(id, 'approve');
const rejectSubmission = (id: string) => handleAction(id, 'reject');

const handleLogout = () => {
  auth.logout();
};

</script>

<style scoped>
.admin-container {
  padding: 2rem 0;
  min-height: calc(100vh - 200px);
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

.add-btn {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.logout-btn {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.loading-state, .error-state, .empty-state {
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

.submissions-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.submission-card {
  background: var(--surface-color, #fff);
  padding: 1.5rem;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.03);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
}

.submission-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  overflow: hidden;
}

.url-label {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.url-link {
  color: var(--primary-color);
  text-decoration: none;
  font-weight: 500;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.url-link:hover {
  text-decoration: underline;
}

.date {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-top: 0.5rem;
}

.submission-actions {
  display: flex;
  gap: 0.75rem;
}

.btn {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  font-weight: 600;
}

.primary-btn {
  background-color: var(--primary-color, #6366f1);
  color: #fff;
}

.blog-admin-section {
  margin-top: 2.5rem;
  padding-top: 2rem;
  border-top: 1px solid var(--border-color, #eaeaea);
}

.blog-section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.blog-section-head h2 {
  margin: 0 0 0.35rem;
  font-size: 1.4rem;
  color: var(--text-color, var(--heading));
}

.blog-section-head p {
  margin: 0;
  color: var(--text-muted);
}

.blog-error,
.blog-empty {
  padding: 1.5rem;
  border-radius: 12px;
  background: var(--surface-color, #fff);
  color: var(--text-muted);
}

.blog-error {
  color: #dc2626;
}

.blog-posts-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.giveaway-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.giveaway-search-input {
  flex: 1;
  min-width: 220px;
  padding: 0.65rem 0.9rem;
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  font: inherit;
  background: var(--surface-color, #fff);
  color: var(--text-color, #333);
}

.giveaway-status-select {
  padding: 0.65rem 0.9rem;
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 8px;
  font: inherit;
  background: var(--surface-color, #fff);
  color: var(--text-color, #333);
}

.giveaway-total {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.secondary-btn {
  background: var(--border-color, #eaeaea);
  color: var(--text-color, #333);
}

.blog-post-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--surface-color, #fff);
  border: 1px solid var(--border-color, #eaeaea);
  border-radius: 12px;
}

.blog-post-info {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}

.blog-post-title {
  color: var(--primary-color, #6366f1);
  font-weight: 600;
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.blog-post-title:hover {
  text-decoration: underline;
}

.blog-post-actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}

.edit-btn {
  background-color: var(--primary-color, #6366f1);
  color: #fff;
}

.approve-btn {
  background-color: #10b981;
  color: #fff;
}

.approve-btn:hover:not(:disabled) {
  background-color: #059669;
}

.reject-btn {
  background-color: #ef4444;
  color: #fff;
}

.reject-btn:hover:not(:disabled) {
  background-color: #dc2626;
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .submission-card {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .submission-actions {
    width: 100%;
  }
  
  .submission-actions .btn {
    flex: 1;
  }

  .blog-post-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .blog-post-actions {
    width: 100%;
  }

  .blog-post-actions .btn {
    flex: 1;
  }
}
</style>
