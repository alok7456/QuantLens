const MetricCard = ({ label, value, icon: Icon, trend, unit = '', className = '' }) => {
  const formatValue = (val) => {
    if (val === null || val === undefined) return 'N/A';
    if (typeof val === 'number') {
      if (Math.abs(val) >= 1e12) return `${(val / 1e12).toFixed(2)}T`;
      if (Math.abs(val) >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
      if (Math.abs(val) >= 1e6) return `${(val / 1e6).toFixed(2)}M`;
      if (Math.abs(val) < 1 && val !== 0) return `${(val * 100).toFixed(2)}%`;
      return val.toFixed(2);
    }
    return val;
  };

  return (
    <div className={`metric-card group ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-surface-400 uppercase tracking-wider">
          {label}
        </span>
        {Icon && (
          <Icon className="h-4 w-4 text-surface-500 group-hover:text-accent-400 transition-colors duration-300" />
        )}
      </div>
      <div className="flex items-end gap-1.5">
        <span className="text-xl font-bold text-surface-100 font-display">
          {formatValue(value)}
        </span>
        {unit && <span className="text-xs text-surface-500 mb-0.5">{unit}</span>}
      </div>
      {trend !== undefined && trend !== null && (
        <div className={`mt-1.5 text-xs font-medium ${
          trend >= 0 ? 'text-neon-green' : 'text-neon-red'
        }`}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(2)}%
        </div>
      )}
    </div>
  );
};

export default MetricCard;
