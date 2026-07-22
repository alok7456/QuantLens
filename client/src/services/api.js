const API_BASE = '/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  const response = await fetch(url, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || `Request failed: ${response.status}`);
  }

  return data;
}

export const api = {
  // Screener
  screenStocks: (queryString = '') => request(`/screen?${queryString}`),
  getScreenerMetadata: () => request('/screen/metadata'),

  // Stock
  getStockProfile: (ticker) => request(`/stocks/${ticker}`),
  getStockChart: (ticker, startDate, endDate) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return request(`/stocks/${ticker}/chart?${params.toString()}`);
  },

  // AI Summary
  generateSummary: (ticker) => request(`/stocks/${ticker}/summary`, { method: 'POST' }),

  // Sync
  syncStock: (ticker) => request(`/sync/${ticker}`, { method: 'POST' }),
  syncBatch: (tickers) => request('/sync/batch', {
    method: 'POST',
    body: JSON.stringify({ tickers }),
  }),
};
