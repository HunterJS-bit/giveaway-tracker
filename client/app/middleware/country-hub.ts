import { COUNTRY_HUBS } from '~/utils/countries';

/**
 * Validates /drzava/{country} routes on every navigation. Similar-shaped
 * dynamic routes are reused by Vue Router, so this must run outside the page
 * component too. /page/1 is redirected to the canonical first page.
 */
export default defineNuxtRouteMiddleware((to) => {
  const country = String(to.params.country || '').toLowerCase();

  if (!COUNTRY_HUBS[country]) {
    throw createError({ statusCode: 404, statusMessage: 'Država nije pronađena' });
  }

  if (to.params.page !== undefined) {
    const page = Number.parseInt(String(to.params.page), 10);
    if (!Number.isFinite(page) || page < 2) {
      return navigateTo(`/drzava/${country}`, { redirectCode: 301 });
    }
  }
});
