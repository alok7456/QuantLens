const variants = {
  default: 'bg-surface-700/60 text-surface-300',
  success: 'bg-neon-green/10 text-neon-green border border-neon-green/20',
  danger: 'bg-neon-red/10 text-neon-red border border-neon-red/20',
  warning: 'bg-neon-amber/10 text-neon-amber border border-neon-amber/20',
  info: 'bg-neon-blue/10 text-neon-blue border border-neon-blue/20',
  accent: 'bg-accent-500/10 text-accent-400 border border-accent-500/20',
};

const Badge = ({ children, variant = 'default', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
