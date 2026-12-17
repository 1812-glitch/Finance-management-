import { useCallback, useEffect, useState } from 'react';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Keep short-lived access token in memory rather than localStorage to mitigate XSS theft.
let accessToken = null;
let refreshPromise = null;

const cache = new Map();
const listeners = new Map();

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearCache() {
  cache.clear();
}

export function invalidateQueries(prefixes) {
  for (const key of cache.keys()) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      cache.delete(key);
      listeners.get(key)?.forEach((fn) => fn());
    }
  }
}

export function useCachedQuery(key, fetcher) {
  const [data, setData] = useState(() => cache.get(key) ?? null);
  const [loading, setLoading] = useState(() => !cache.has(key));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    if (!cache.has(key)) setLoading(true);
    try {
      const result = await fetcher();
      cache.set(key, result);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [key, fetcher]);

  useEffect(() => {
    const subs = listeners.get(key) || new Set();
    subs.add(load);
    listeners.set(key, subs);
    load();
    return () => subs.delete(load);
  }, [key, load]);

  return { data, loading, error, reload: load };
}

export async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const payload = await res.json();
        setAccessToken(payload.accessToken);
        return payload;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(path, { method = 'GET', body, retry = true } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshed = await refreshSession();
    if (refreshed) return request(path, { method, body, retry: false });
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error?.message || 'Request failed. Please try again.');
    err.status = res.status;
    err.fields = data?.error?.fields || {};
    throw err;
  }
  return data;
}

function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const api = {
  auth: {
    me: () => request('/auth/me'),
    login: (body) => request('/auth/login', { method: 'POST', body }),
    register: (body) => request('/auth/register', { method: 'POST', body }),
    logout: () => request('/auth/logout', { method: 'POST' }),
  },
  overview: (month) => request(`/overview${toQuery({ month })}`),
  transactions: {
    list: (params) => request(`/transactions${toQuery(params)}`),
    create: (body) => request('/transactions', { method: 'POST', body }),
    update: (id, body) => request(`/transactions/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/transactions/${id}`, { method: 'DELETE' }),
  },
  budgets: {
    list: (month) => request(`/budgets${toQuery({ month })}`),
    create: (body) => request('/budgets', { method: 'POST', body }),
    update: (id, body) => request(`/budgets/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/budgets/${id}`, { method: 'DELETE' }),
  },
  pots: {
    list: () => request('/pots'),
    create: (body) => request('/pots', { method: 'POST', body }),
    update: (id, body) => request(`/pots/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/pots/${id}`, { method: 'DELETE' }),
    deposit: (id, amount) => request(`/pots/${id}/deposit`, { method: 'POST', body: { amount } }),
    withdraw: (id, amount) => request(`/pots/${id}/withdraw`, { method: 'POST', body: { amount } }),
  },
  bills: {
    list: (params) => request(`/recurring-bills${toQuery(params)}`),
    create: (body) => request('/recurring-bills', { method: 'POST', body }),
    update: (id, body) => request(`/recurring-bills/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/recurring-bills/${id}`, { method: 'DELETE' }),
    pay: (id, period) => request(`/recurring-bills/${id}/pay`, { method: 'POST', body: { period } }),
  },
};
