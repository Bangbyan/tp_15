const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'warung_token';

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Abaikan error akses storage
  }
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  const authToken = token !== undefined ? token : getStoredToken();

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Tidak dapat terhubung ke server backend. Pastikan server Node.js berjalan di port 3000.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const errInfo = payload?.error || {};
    throw new ApiError(
      errInfo.message || `Permintaan gagal (HTTP ${response.status}).`,
      {
        status: response.status,
        code: errInfo.code || 'HTTP_ERROR',
        details: errInfo.details || null
      }
    );
  }

  return payload?.data;
}

/**
 * Seluruh panggilan AI melewati backend Node.js.
 * TIDAK ADA API key AI apa pun yang disimpan atau dikirim dari frontend.
 */
export const api = {
  health: () => request('/health'),
  getStatsSummary: () => request('/stats/summary'),

  // Auth
  login: (identifier, password) =>
    request('/auth/login', { method: 'POST', body: { identifier, password } }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: payload }),
  checkEmail: (email) =>
    request(`/auth/check-email?email=${encodeURIComponent(email)}`),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: { email } }),
  me: () => request('/auth/me'),

  // Menus
  getMenus: ({ category = 'all', q = '', signal } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    return request(`/menus?${params.toString()}`, { signal });
  },
  createMenu: (payload) => request('/menus', { method: 'POST', body: payload }),
  updateMenuStock: (id, stock) =>
    request(`/menus/${encodeURIComponent(id)}/stock`, { method: 'PATCH', body: { stock } }),
  deleteMenu: (id) =>
    request(`/menus/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Orders & Dashboard State
  getDashboardState: () => request('/orders/dashboard'),
  updateStoreStatus: (storeOpen) =>
    request('/orders/store-status', { method: 'PATCH', body: { storeOpen } }),
  simulateOrder: () => request('/orders/simulate', { method: 'POST' }),
  updateOrderStatus: (id, status) =>
    request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  cancelOrder: (id) =>
    request(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearTransactions: () => request('/transactions', { method: 'DELETE' }),

  // AI Draft Assistant (hanya mengembalikan DRAF, tidak menyimpan ke database)
  parseMenuWithAI: (text) =>
    request('/ai/parse-menu', { method: 'POST', body: { text } })
};
