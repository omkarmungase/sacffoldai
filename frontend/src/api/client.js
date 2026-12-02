const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_STORAGE_KEY = 'scaffoldai_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiRequest(path, { method = 'GET', body = null, headers = {} } = {}) {
  const token = getStoredToken();
  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : null,
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Unexpected server response',
  }));

  if (!response.ok) {
    const error = new Error(payload.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.details = payload.details || null;
    throw error;
  }

  return payload;
}

export const authApi = {
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  me: () => apiRequest('/auth/me'),
};

export const userApi = {
  getProfile: () => apiRequest('/users/profile'),
  updateProfile: (data) => apiRequest('/users/profile', { method: 'PUT', body: data }),
  changePassword: (data) => apiRequest('/users/password', { method: 'PUT', body: data }),
};

export const interviewApi = {
  getDashboard: () => apiRequest('/interviews/dashboard'),
  getHistory: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/interviews/history${qs ? `?${qs}` : ''}`);
  },
  compare: (ids) => apiRequest(`/interviews/compare?ids=${encodeURIComponent(ids.join(','))}`),
  create: (config) => apiRequest('/interviews', { method: 'POST', body: config }),
  getById: (id) => apiRequest(`/interviews/${id}`),
  submitAnswer: (id, payload) =>
    apiRequest(`/interviews/${id}/answer`, { method: 'POST', body: payload }),
  complete: (id) => apiRequest(`/interviews/${id}/complete`, { method: 'POST' }),
  delete: (id) => apiRequest(`/interviews/${id}`, { method: 'DELETE' }),
};
