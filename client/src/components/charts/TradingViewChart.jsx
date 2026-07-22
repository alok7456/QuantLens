import { useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

const TradingViewChart = ({ data = [], height = 400, type = 'candlestick' }) => {
  const chartContainerRef = useRef();
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    // Clear existing chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(51, 65, 85, 0.3)' },
        horzLines: { color: 'rgba(51, 65, 85, 0.3)' },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: 'rgba(99, 102, 241, 0.4)', width: 1, style: 2, labelBackgroundColor: '#4f46e5' },
        horzLine: { color: 'rgba(99, 102, 241, 0.4)', width: 1, style: 2, labelBackgroundColor: '#4f46e5' },
      },
      rightPriceScale: {
        borderColor: 'rgba(51, 65, 85, 0.5)',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: 'rgba(51, 65, 85, 0.5)',
        timeVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      width: chartContainerRef.current.clientWidth,
      height,
    });

    chartRef.current = chart;

    // Format data for TradingView
    const formattedData = data.map((d) => ({
      time: new Date(d.date).toISOString().split('T')[0],
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    if (type === 'candlestick') {
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#34d399',
        downColor: '#f87171',
        borderDownColor: '#f87171',
        borderUpColor: '#34d399',
        wickDownColor: '#f87171',
        wickUpColor: '#34d399',
      });
      candleSeries.setData(formattedData);
    } else {
      const areaSeries = chart.addAreaSeries({
        topColor: 'rgba(99, 102, 241, 0.4)',
        bottomColor: 'rgba(99, 102, 241, 0.02)',
        lineColor: '#6366f1',
        lineWidth: 2,
      });
      areaSeries.setData(formattedData.map((d) => ({ time: d.time, value: d.close })));
    }

    chart.timeScale().fitContent();

    // Resize handler
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [data, height, type]);

  if (data.length === 0) {
    return (
      <div className="glass flex items-center justify-center" style={{ height }}>
        <p className="text-surface-500 text-sm">No chart data available. Sync this stock first.</p>
      </div>
    );
  }

  return (
    <div className="glass p-1 overflow-hidden">
      <div ref={chartContainerRef} style={{ height }} />
    </div>
  );
};

export default TradingViewChart;
