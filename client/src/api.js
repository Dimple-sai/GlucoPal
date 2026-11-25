const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sweety_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

async function request(method, path, { body, params } = {}) {
  const url = new URL(BASE + path, window.location.origin);
  Object.entries(params || {}).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, v));

  const token = tokenStore.get();
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Please check your connection.', 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // A 401 on a non-auth call means the saved token is no longer valid.
    if (res.status === 401 && !path.startsWith('/auth/login')) onUnauthorized();
    throw new ApiError(data?.error || 'Something went wrong.', res.status, data?.errors);
  }
  return data;
}

export const api = {
  register: (body) => request('POST', '/auth/register', { body }),
  login: (body) => request('POST', '/auth/login', { body }),
  me: () => request('GET', '/auth/me'),
  getReadings: (params) => request('GET', '/readings', { params }),
  createReading: (body) => request('POST', '/readings', { body }),
  updateReading: (id, body) => request('PUT', `/readings/${id}`, { body }),
  deleteReading: (id) => request('DELETE', `/readings/${id}`),
  getReports: (date) => request('GET', '/reports', { params: { date } }),
};
