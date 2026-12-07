const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getLocations: () => request('/api/locations'),
  getAnalytics: () => request('/api/analytics'),
  getModelInfo: () => request('/api/model-info'),
  getHistory: (limit = 50) => request(`/api/history?limit=${limit}`),
  predictPrice: (payload) =>
    request('/api/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteHistoryItem: (id) =>
    request(`/api/history/${id}`, {
      method: 'DELETE',
    }),
};
