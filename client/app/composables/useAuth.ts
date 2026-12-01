import { useState, useRuntimeConfig, useRequestEvent } from '#imports';

interface User {
    id: string;
    email: string;
    role: string;
}

const parseCookie = (header: string | undefined, name: string): string | null => {
    if (!header) return null;
    for (const part of header.split(';')) {
        const [key, ...rest] = part.trim().split('=');
        if (key === name) {
            try { return decodeURIComponent(rest.join('=')); } catch { return rest.join('='); }
        }
    }
    return null;
};

export const useAuth = () => {
    const config = useRuntimeConfig();
    const apiBase = config.public.apiBase || 'http://localhost:3000';
    const user = useState<User | null>('auth_user', () => null);

    // Older builds stored the JWT in a JS-readable cookie on the frontend
    // domain. Remove any leftover value; sessions now live only in the API's
    // HttpOnly cookie.
    if (import.meta.client) {
        const legacyToken = useCookie<string | null>('auth_token');
        if (legacyToken.value) legacyToken.value = null;
    }

    // The JWT lives in an HttpOnly cookie set by the API, so JS cannot read it.
    // During SSR we forward the incoming cookie as a Bearer header so admin
    // routes still work on a hard reload; in the browser the cookie is sent
    // automatically with `credentials: 'include'`.
    const serverToken = (): string | null =>
        import.meta.server ? parseCookie(useRequestEvent()?.node.req.headers.cookie, 'auth_token') : null;

    const checkAuthStatus = async () => {
        try {
            const token = serverToken();
            // No cookie on the incoming SSR request means there is no session;
            // skip the pointless API round trip. Browsers can't read the
            // HttpOnly cookie, so they always ask the API to validate it.
            if (import.meta.server && !token) {
                user.value = null;
                return;
            }
            const data = await $fetch<{ user: User }>(`${apiBase}/api/auth/me`, {
                credentials: 'include',
                ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
            });
            user.value = data.user ?? null;
        } catch {
            user.value = null;
        }
    };

    const logout = async () => {
        try {
            await $fetch(`${apiBase}/api/auth/logout`, {
                method: 'POST',
                credentials: 'include',
            });
        } catch {
            // Clearing local state is enough even if the request fails.
        }
        user.value = null;
        if (import.meta.client) {
            window.location.href = '/';
        }
    };

    const setSession = (newUser: User) => {
        user.value = newUser;
    };

    return {
        user,
        isAuthenticated: computed(() => !!user.value),
        isAdmin: computed(() => user.value?.role === 'admin'),
        checkAuthStatus,
        setSession,
        logout,
    };
};
