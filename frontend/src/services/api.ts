import axios, { type AxiosError } from 'axios';

let memoryAuthToken: string | null = null;
const guestCartSessionId = `rilli_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;

export function setAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function getGuestSessionId(): string {
  return guestCartSessionId;
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const browserHost = window.location.hostname;
    const isBrowserLocal = browserHost === 'localhost' || browserHost === '127.0.0.1';
    const isConfiguredLocal =
      Boolean(configured) && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configured!);

    if (import.meta.env.DEV && isConfiguredLocal && !isBrowserLocal) {
      return '/api';
    }
  }
  return configured || '/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

function normalizePath(path: string): string {
  if (path.startsWith('/api/')) return path.slice(4);
  if (path === '/api') return '';
  return path.startsWith('/') ? path : `/${path}`;
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

httpClient.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers['X-Cart-Session'] = guestCartSessionId;
  if (memoryAuthToken) {
    config.headers['Authorization'] = `Bearer ${memoryAuthToken}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }
  return config;
});

function extractError(err: unknown): Error {
  const axErr = err as AxiosError<{ error?: string; message?: string }>;
  const serverMsg = axErr?.response?.data?.error || axErr?.response?.data?.message;
  if (serverMsg) return new Error(serverMsg);
  if (axErr?.message) return new Error(axErr.message);
  return new Error('Network request failed');
}

function ensureJsonObject<T>(data: T): T {
  if (data === null || typeof data !== 'object') {
    throw new Error('Unexpected non-JSON response received from API');
  }
  return data;
}

export const api = {
  get: async <T>(path: string): Promise<T> => {
    try {
      const res = await httpClient.get<T>(normalizePath(path));
      return ensureJsonObject(res.data);
    } catch (err) {
      throw extractError(err);
    }
  },
  post: async <T>(path: string, body?: unknown): Promise<T> => {
    try {
      const res = await httpClient.post<T>(normalizePath(path), body ?? {});
      return ensureJsonObject(res.data);
    } catch (err) {
      throw extractError(err);
    }
  },
  put: async <T>(path: string, body?: unknown): Promise<T> => {
    try {
      const res = await httpClient.put<T>(normalizePath(path), body ?? {});
      return ensureJsonObject(res.data);
    } catch (err) {
      throw extractError(err);
    }
  },
  patch: async <T>(path: string, body?: unknown): Promise<T> => {
    try {
      const res = await httpClient.patch<T>(normalizePath(path), body ?? {});
      return ensureJsonObject(res.data);
    } catch (err) {
      throw extractError(err);
    }
  },
  delete: async <T>(path: string): Promise<T> => {
    try {
      const res = await httpClient.delete<T>(normalizePath(path));
      return ensureJsonObject(res.data);
    } catch (err) {
      throw extractError(err);
    }
  },
};
