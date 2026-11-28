const originOf = (value: string): string | null => {
  try { return new URL(value).origin; } catch { return null; }
};

/**
 * Security headers for every frontend response. Applied on the request hook so
 * static assets get them too; `render:response` additionally strips Nuxt's
 * hardcoded X-Powered-By header before Nitro writes the response headers.
 */
export default defineNitroPlugin((nitroApp) => {
  const applyHeaders = (event: any) => {
    if (event.node.res.headersSent) return;

    const config = useRuntimeConfig(event);
    const apiOrigin = originOf(String(config.public.apiBase || ''));
    const connectSources = ["'self'", 'https://accounts.google.com', ...(apiOrigin ? [apiOrigin] : [])];
    const imageSources = ["'self'", 'data:', 'blob:', 'https://*.r2.dev', ...(apiOrigin ? [apiOrigin] : [])];

    const headers: Record<string, string> = {
      // Nuxt requires inline scripts/styles for hydration; keep everything
      // else locked down (no plugins, no object tags, no third-party frames).
      'Content-Security-Policy': [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "form-action 'self'",
        "script-src 'self' 'unsafe-inline' https://accounts.google.com",
        "style-src 'self' 'unsafe-inline'",
        `img-src ${imageSources.join(' ')}`,
        "font-src 'self' data:",
        `connect-src ${connectSources.join(' ')}`,
        'frame-src https://accounts.google.com',
        'upgrade-insecure-requests',
      ].join('; '),
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
      // Google Sign-In needs a popup with an opener; DENY/same-origin would break it.
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Cross-Origin-Resource-Policy': 'same-origin',
    };

    for (const [name, value] of Object.entries(headers)) {
      event.node.res.setHeader(name, value);
    }
  };

  nitroApp.hooks.hook('request', (event) => applyHeaders(event));

  nitroApp.hooks.hook('render:response', (response, ctx) => {
    if (response.headers) delete response.headers['x-powered-by'];
    applyHeaders(ctx.event);
  });
});
