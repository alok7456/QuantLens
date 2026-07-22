import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, TrendingUp, TrendingDown, RefreshCw, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { api } from '../services/api';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';

const DEFAULT_FILTERS = {
  sector: '',
  peRatio_lt: '',
  peRatio_gt: '',
  marketCap_gte: '',
  dividendYield_gte: '',
  returnOnEquity_gte: '',
  debtToEquity_lte: '',
  beta_lte: '',
};

const Screener = () => {
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, count: 0, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('-marketCap');
  const [page, setPage] = useState(1);
  const [metadata, setMetadata] = useState({ sectors: [], industries: [] });
  const [showFilters, setShowFilters] = useState(true);
  const [syncTicker, setSyncTicker] = useState('');
  const [syncing, setSyncing] = useState(false);
  const limit = 25;

  // Fetch metadata for dropdowns
  useEffect(() => {
    api.getScreenerMetadata()
      .then((res) => setMetadata(res.data))
      .catch(() => {});
  }, []);

  // Build query string from filters
  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.sector) params.append('sector', filters.sector);
    if (filters.peRatio_lt) params.append('peRatio[lte]', filters.peRatio_lt);
    if (filters.peRatio_gt) params.append('peRatio[gte]', filters.peRatio_gt);
    if (filters.marketCap_gte) params.append('marketCap[gte]', filters.marketCap_gte);
    if (filters.dividendYield_gte) params.append('dividendYield[gte]', filters.dividendYield_gte);
    if (filters.returnOnEquity_gte) params.append('returnOnEquity[gte]', filters.returnOnEquity_gte);
    if (filters.debtToEquity_lte) params.append('debtToEquity[lte]', filters.debtToEquity_lte);
    if (filters.beta_lte) params.append('beta[lte]', filters.beta_lte);
    params.append('sort', sort);
    params.append('page', page);
    params.append('limit', limit);
    return params.toString();
  }, [filters, sort, page]);

  // Fetch stocks
  useEffect(() => {
    setLoading(true);
    setError(null);
    api.screenStocks(buildQuery())
      .then((res) => {
        setStocks(res.data);
        setMeta(res.meta);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleSort = (field) => {
    setSort((prev) => (prev === field ? `-${field}` : prev === `-${field}` ? field : `-${field}`));
    setPage(1);
  };

  const handleSync = async () => {
    if (!syncTicker.trim()) return;
    setSyncing(true);
    try {
      await api.syncStock(syncTicker.trim());
      setSyncTicker('');
    } catch (e) { /* ignore */ }
    setSyncing(false);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const fmtNum = (v, decimals = 2) => {
    if (v === null || v === undefined) return '—';
    if (Math.abs(v) >= 1e12) return `$${(v / 1e12).toFixed(decimals)}T`;
    if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(decimals)}B`;
    if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(decimals)}M`;
    return v.toFixed(decimals);
  };

  const fmtPct = (v) => {
    if (v === null || v === undefined) return '—';
    return `${(v * 100).toFixed(2)}%`;
  };

  const columns = [
    { key: 'ticker', label: 'Ticker', sortable: false },
    { key: 'companyName', label: 'Company', sortable: false },
    { key: 'sector', label: 'Sector', sortable: false },
    { key: 'currentPrice', label: 'Price', sortable: true },
    { key: 'marketCap', label: 'Market Cap', sortable: true },
    { key: 'peRatio', label: 'P/E', sortable: true },
    { key: 'returnOnEquity', label: 'ROE', sortable: true },
    { key: 'debtToEquity', label: 'D/E', sortable: true },
    { key: 'dividendYield', label: 'Div Yield', sortable: true },
    { key: 'beta', label: 'Beta', sortable: true },
  ];

  const totalPages = Math.ceil(meta.total / limit) || 1;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display gradient-text">Stock Screener</h1>
          <p className="text-surface-400 text-sm mt-1">
            {meta.total} stocks found · Multi-factor screening with AI analytics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Sync ticker (e.g. AAPL)"
              value={syncTicker}
              onChange={(e) => setSyncTicker(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleSync()}
              className="input-field w-48 text-sm"
            />
            <button onClick={handleSync} disabled={syncing} className="btn-primary flex items-center gap-2 text-sm">
              {syncing ? <Spinner size="sm" /> : <RefreshCw className="h-4 w-4" />}
              Sync
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="glass p-5 mb-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-accent-400" />
            <h2 className="text-sm font-semibold text-surface-200">Screening Filters</h2>
          </div>
          <div className="flex gap-2">
            <button onClick={resetFilters} className="text-xs text-surface-400 hover:text-surface-200 transition-colors">
              Reset All
            </button>
            <button onClick={() => setShowFilters(!showFilters)} className="text-xs text-accent-400 hover:text-accent-300 transition-colors">
              {showFilters ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Sector</label>
              <select
                value={filters.sector}
                onChange={(e) => handleFilterChange('sector', e.target.value)}
                className="select-field text-sm"
              >
                <option value="">All Sectors</option>
                {metadata.sectors.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">P/E Ratio (max)</label>
              <input
                type="number" placeholder="e.g. 25"
                value={filters.peRatio_lt}
                onChange={(e) => handleFilterChange('peRatio_lt', e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Min Market Cap</label>
              <select
                value={filters.marketCap_gte}
                onChange={(e) => handleFilterChange('marketCap_gte', e.target.value)}
                className="select-field text-sm"
              >
                <option value="">Any</option>
                <option value="10000000000">Large Cap ($10B+)</option>
                <option value="2000000000">Mid Cap ($2B+)</option>
                <option value="300000000">Small Cap ($300M+)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Min ROE</label>
              <input
                type="number" step="0.01" placeholder="e.g. 0.15"
                value={filters.returnOnEquity_gte}
                onChange={(e) => handleFilterChange('returnOnEquity_gte', e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Max D/E Ratio</label>
              <input
                type="number" step="0.1" placeholder="e.g. 1.5"
                value={filters.debtToEquity_lte}
                onChange={(e) => handleFilterChange('debtToEquity_lte', e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Min Div Yield</label>
              <input
                type="number" step="0.001" placeholder="e.g. 0.02"
                value={filters.dividendYield_gte}
                onChange={(e) => handleFilterChange('dividendYield_gte', e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1.5">Max Beta</label>
              <input
                type="number" step="0.1" placeholder="e.g. 1.5"
                value={filters.beta_lte}
                onChange={(e) => handleFilterChange('beta_lte', e.target.value)}
                className="input-field text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="glass overflow-hidden animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-neon-red text-sm">{error}</p>
            <p className="text-surface-500 text-xs mt-2">Make sure the backend server is running on port 5000.</p>
          </div>
        ) : stocks.length === 0 ? (
          <div className="text-center py-20">
            <Search className="h-12 w-12 text-surface-600 mx-auto mb-4" />
            <p className="text-surface-400">No stocks found. Try syncing some tickers first.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-700/50">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      onClick={() => col.sortable && handleSort(col.key)}
                      className={`px-5 py-4 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider ${
                        col.sortable ? 'cursor-pointer hover:text-surface-200 transition-colors select-none' : ''
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        {col.sortable && (
                          <ArrowUpDown className={`h-3 w-3 ${
                            sort === col.key || sort === `-${col.key}` ? 'text-accent-400' : 'text-surface-600'
                          }`} />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-800/50">
                {stocks.map((stock, i) => (
                  <tr
                    key={stock.ticker || i}
                    onClick={() => navigate(`/stock/${stock.ticker}`)}
                    className="hover:bg-surface-800/40 cursor-pointer transition-colors duration-150 group"
                  >
                    <td className="px-5 py-4">
                      <span className="font-bold text-accent-400 group-hover:text-accent-300 transition-colors">
                        {stock.ticker}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-surface-200 max-w-[200px] truncate">
                      {stock.companyName}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant="info">{stock.sector}</Badge>
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-surface-100">
                      ${stock.currentPrice?.toFixed(2) ?? '—'}
                    </td>
                    <td className="px-5 py-4 text-sm text-surface-300">{fmtNum(stock.marketCap)}</td>
                    <td className="px-5 py-4 text-sm text-surface-300">{stock.peRatio?.toFixed(2) ?? '—'}</td>
                    <td className="px-5 py-4 text-sm">
                      <span className={stock.returnOnEquity > 0.15 ? 'text-neon-green' : 'text-surface-300'}>
                        {fmtPct(stock.returnOnEquity)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm">
                      <span className={stock.debtToEquity > 100 ? 'text-neon-red' : 'text-surface-300'}>
                        {stock.debtToEquity?.toFixed(2) ?? '—'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-surface-300">{fmtPct(stock.dividendYield)}</td>
                    <td className="px-5 py-4 text-sm text-surface-300">{stock.beta?.toFixed(2) ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && stocks.length > 0 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-surface-700/50">
            <p className="text-xs text-surface-500">
              Showing {(page - 1) * limit + 1}–{Math.min(page * limit, meta.total)} of {meta.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-secondary p-2 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm text-surface-300 px-2">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="btn-secondary p-2 disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Screener;
