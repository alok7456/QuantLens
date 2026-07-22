import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, TrendingUp, TrendingDown, Sparkles, RefreshCw, DollarSign,
  BarChart3, Shield, Percent, Activity, Target, PieChart, Layers
} from 'lucide-react';
import { api } from '../services/api';
import TradingViewChart from '../components/charts/TradingViewChart';
import MetricCard from '../components/ui/MetricCard';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';

const StockDetail = () => {
  const { ticker } = useParams();
  const [stock, setStock] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api.getStockProfile(ticker)
      .then((res) => setStock(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    setChartLoading(true);
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 1);
    api.getStockChart(ticker, startDate.toISOString().split('T')[0])
      .then((res) => setChartData(res.data))
      .catch(() => {})
      .finally(() => setChartLoading(false));
  }, [ticker]);

  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await api.generateSummary(ticker);
      setStock((prev) => ({ ...prev, aiSummary: res.data }));
    } catch (e) { /* ignore */ }
    setSummaryLoading(false);
  };

  const fmtNum = (v, prefix = '') => {
    if (v === null || v === undefined) return '—';
    if (Math.abs(v) >= 1e12) return `${prefix}${(v / 1e12).toFixed(2)}T`;
    if (Math.abs(v) >= 1e9) return `${prefix}${(v / 1e9).toFixed(2)}B`;
    if (Math.abs(v) >= 1e6) return `${prefix}${(v / 1e6).toFixed(2)}M`;
    return `${prefix}${v.toFixed(2)}`;
  };

  const fmtPct = (v) => {
    if (v === null || v === undefined) return '—';
    return `${(v * 100).toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !stock) {
    return (
      <div className="text-center py-20 animate-fade-in">
        <p className="text-neon-red text-lg font-medium">Stock not found</p>
        <p className="text-surface-500 text-sm mt-2">{error || `No data for ${ticker}. Try syncing it first.`}</p>
        <Link to="/" className="btn-primary inline-block mt-6">← Back to Screener</Link>
      </div>
    );
  }

  const priceChange = stock.currentPrice && stock.fiftyDayAverage
    ? ((stock.currentPrice - stock.fiftyDayAverage) / stock.fiftyDayAverage) * 100
    : null;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Back Button */}
      <Link to="/" className="inline-flex items-center gap-2 text-surface-400 hover:text-surface-200 text-sm transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Screener
      </Link>

      {/* Header */}
      <div className="glass p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold font-display text-surface-100">{stock.ticker}</h1>
              <Badge variant="info">{stock.sector}</Badge>
              <Badge variant="accent">{stock.exchange}</Badge>
            </div>
            <p className="text-surface-400 text-sm">{stock.companyName} · {stock.industry}</p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold font-display text-surface-100">
              ${stock.currentPrice?.toFixed(2) ?? '—'}
            </p>
            {priceChange !== null && (
              <div className={`flex items-center justify-end gap-1 mt-1 text-sm font-medium ${
                priceChange >= 0 ? 'text-neon-green' : 'text-neon-red'
              }`}>
                {priceChange >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}% vs 50D Avg
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <h2 className="text-lg font-semibold font-display text-surface-200 mb-3 flex items-center gap-2">
          <Activity className="h-5 w-5 text-accent-400" /> Price Chart (1Y)
        </h2>
        {chartLoading ? (
          <div className="glass flex items-center justify-center" style={{ height: 400 }}>
            <Spinner size="lg" />
          </div>
        ) : (
          <TradingViewChart data={chartData} height={400} type="candlestick" />
        )}
      </div>

      {/* AI Summary */}
      <div className="glass p-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold font-display text-surface-200 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-neon-amber" /> AI Analytics Summary
          </h2>
          <button
            onClick={handleGenerateSummary}
            disabled={summaryLoading}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            {summaryLoading ? <Spinner size="sm" /> : <RefreshCw className="h-4 w-4" />}
            {stock.aiSummary?.content ? 'Refresh' : 'Generate'}
          </button>
        </div>
        {stock.aiSummary?.content ? (
          <div>
            <p className="text-surface-300 text-sm leading-relaxed whitespace-pre-wrap">
              {stock.aiSummary.content}
            </p>
            <p className="text-surface-600 text-xs mt-3">
              Generated by {stock.aiSummary.model} · {new Date(stock.aiSummary.generatedAt).toLocaleString()}
            </p>
          </div>
        ) : (
          <div className="text-center py-8">
            <Sparkles className="h-8 w-8 text-surface-600 mx-auto mb-3" />
            <p className="text-surface-500 text-sm">Click "Generate" to create an AI-powered analysis using Google Gemini.</p>
          </div>
        )}
      </div>

      {/* Fundamentals Grid */}
      <div className="animate-slide-up" style={{ animationDelay: '0.3s' }}>
        <h2 className="text-lg font-semibold font-display text-surface-200 mb-4">Fundamental Metrics</h2>

        {/* Valuation */}
        <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <DollarSign className="h-3.5 w-3.5" /> Valuation
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">
          <MetricCard label="Market Cap" value={stock.marketCap} icon={PieChart} />
          <MetricCard label="Enterprise Value" value={stock.enterpriseValue} icon={Layers} />
          <MetricCard label="P/E Ratio" value={stock.peRatio} icon={Target} />
          <MetricCard label="PEG Ratio" value={stock.pegRatio} icon={Target} />
          <MetricCard label="P/B Ratio" value={stock.priceToBook} icon={Target} />
          <MetricCard label="P/S Ratio" value={stock.priceToSales} icon={Target} />
          <MetricCard label="EV/Revenue" value={stock.evToRevenue} icon={Target} />
          <MetricCard label="EV/EBITDA" value={stock.evToEbitda} icon={Target} />
          <MetricCard label="Forward P/E" value={stock.forwardPE} icon={Target} />
          <MetricCard label="EPS" value={stock.eps} icon={DollarSign} />
        </div>

        {/* Profitability */}
        <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <BarChart3 className="h-3.5 w-3.5" /> Profitability
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">
          <MetricCard label="ROE" value={stock.returnOnEquity} icon={BarChart3} />
          <MetricCard label="ROA" value={stock.returnOnAssets} icon={BarChart3} />
          <MetricCard label="Profit Margin" value={stock.profitMargin} icon={Percent} />
          <MetricCard label="Operating Margin" value={stock.operatingMargin} icon={Percent} />
          <MetricCard label="Gross Margin" value={stock.grossMargin} icon={Percent} />
        </div>

        {/* Financial Health */}
        <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Shield className="h-3.5 w-3.5" /> Financial Health
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">
          <MetricCard label="Debt/Equity" value={stock.debtToEquity} icon={Shield} />
          <MetricCard label="Current Ratio" value={stock.currentRatio} icon={Shield} />
          <MetricCard label="Quick Ratio" value={stock.quickRatio} icon={Shield} />
          <MetricCard label="Total Debt" value={stock.totalDebt} icon={DollarSign} />
          <MetricCard label="Total Cash" value={stock.totalCash} icon={DollarSign} />
        </div>

        {/* Volatility & Dividend */}
        <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Activity className="h-3.5 w-3.5" /> Volatility & Dividend
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          <MetricCard label="Beta" value={stock.beta} icon={Activity} />
          <MetricCard label="52W High" value={stock.fiftyTwoWeekHigh} icon={TrendingUp} />
          <MetricCard label="52W Low" value={stock.fiftyTwoWeekLow} icon={TrendingDown} />
          <MetricCard label="50D Avg" value={stock.fiftyDayAverage} icon={Target} />
          <MetricCard label="200D Avg" value={stock.twoHundredDayAverage} icon={Target} />
          <MetricCard label="Div Yield" value={stock.dividendYield} icon={Percent} />
          <MetricCard label="Div Rate" value={stock.dividendRate} icon={DollarSign} />
          <MetricCard label="Payout Ratio" value={stock.payoutRatio} icon={Percent} />
        </div>
      </div>
    </div>
  );
};

export default StockDetail;
