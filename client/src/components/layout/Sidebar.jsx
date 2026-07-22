import { NavLink } from 'react-router-dom';
import { BarChart3, Search, TrendingUp, Sparkles } from 'lucide-react';

const navItems = [
  { to: '/', icon: BarChart3, label: 'Screener' },
];

const Sidebar = () => {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 glass-strong z-50 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-surface-700/50">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-accent-500 to-neon-blue flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold font-display gradient-text">QuantLens</h1>
            <p className="text-[10px] text-surface-500 uppercase tracking-widest">AI Analytics</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-accent-500/10 text-accent-400 border border-accent-500/20'
                  : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800/60'
              }`
            }
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-surface-700/50">
        <div className="glass p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-3.5 w-3.5 text-neon-amber" />
            <span className="text-xs font-medium text-surface-300">Powered by</span>
          </div>
          <p className="text-[11px] text-surface-500">Google Gemini AI</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
