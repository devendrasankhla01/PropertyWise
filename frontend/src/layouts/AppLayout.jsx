import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Building2,
  Calculator,
  Cpu,
  History,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  X,
} from 'lucide-react';

const NAV_SECTIONS = [
  {
    heading: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/predict', label: 'Predict Price', icon: Calculator },
    ],
  },
  {
    heading: 'Analytics & Records',
    items: [
      { to: '/insights', label: 'Location Insights', icon: MapPin },
      { to: '/history', label: 'Prediction History', icon: History },
    ],
  },
  {
    heading: 'System',
    items: [
      { to: '/model', label: 'Model Information', icon: Cpu },
      { to: '/about', label: 'About Project', icon: Info },
    ],
  },
];

const PAGE_TITLES = {
  '/': 'Market & Prediction Overview',
  '/predict': 'Property Price Estimator',
  '/insights': 'Bengaluru Location Insights',
  '/history': 'Saved Prediction History',
  '/model': 'ML Model Evaluation',
  '/about': 'About PropertyWise',
};

export default function AppLayout({ health }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const currentTitle = PAGE_TITLES[pathname] || 'PropertyWise';

  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100 border border-transparent'
    }`;

  const renderNav = (onItemClick) => (
    <nav className="space-y-6">
      {NAV_SECTIONS.map((section) => (
        <div key={section.heading}>
          <p className="px-3.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {section.heading}
          </p>
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={navLinkClass}
                  onClick={onItemClick}
                >
                  <Icon className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0B1324] text-white border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <span className="font-display font-semibold text-white text-sm block leading-tight">
              PropertyWise
            </span>
            <span className="text-[11px] text-slate-400 block leading-tight">{currentTitle}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#0B1324] text-white h-full border-r border-white/10 p-5 flex flex-col justify-between z-50 overflow-y-auto">
            <div>
              <div className="flex items-center gap-3 px-2 pb-5 mb-5 border-b border-white/10">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display font-bold text-white text-base block">
                    PropertyWise
                  </span>
                  <span className="text-[11px] text-emerald-400/90 block">
                    Bengaluru Valuation AI
                  </span>
                </div>
              </div>
              {renderNav(() => setMobileOpen(false))}
            </div>
            <div className="pt-6">
              <StatusFooter health={health} />
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Midnight Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1324] text-white border-r border-slate-900 px-4 py-6 justify-between">
        <div className="overflow-y-auto">
          <div className="flex items-center gap-3 px-2 pb-6 mb-6 border-b border-white/10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_4px_14px_rgba(16,185,129,0.35)]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-white text-base leading-tight tracking-tight">
                PropertyWise
              </h1>
              <p className="text-[11px] text-emerald-400/90 font-medium">Bengaluru ML Valuation</p>
            </div>
          </div>

          {renderNav(undefined)}
        </div>

        <StatusFooter health={health} />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Frosted Top Bar */}
        <div className="hidden lg:flex items-center justify-between px-8 py-3.5 bg-white/75 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-400">PropertyWise</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-[#0B1324]">{currentTitle}</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <StatusPill
              label="ML Pipeline"
              ok={Boolean(health?.model_loaded)}
              okText="Ready"
              offText="Checking"
            />
            <StatusPill
              label="MongoDB"
              ok={Boolean(health?.database?.connected)}
              okText="Connected"
              offText="Offline"
            />
          </div>
        </div>

        <main className="flex-1">
          <div
            key={pathname}
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 animate-fade-up"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function StatusPill({ label, ok, okText, offText }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-2xs text-slate-600">
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          ok ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]' : 'bg-slate-400'
        }`}
      />
      <span className="text-slate-400">{label}:</span>
      <span className="font-semibold text-[#0B1324]">{ok ? okText : offText}</span>
    </span>
  );
}

function StatusFooter({ health }) {
  const apiOk = health?.model_loaded;
  const dbOk = health?.database?.connected;

  return (
    <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-slate-400 font-medium">ML API</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
          <span
            className={`w-2 h-2 rounded-full ${
              apiOk ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-amber-400'
            }`}
          />
          {apiOk ? 'Ready' : 'Checking'}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-slate-400 font-medium">MongoDB</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
          <span className={`w-2 h-2 rounded-full ${dbOk ? 'bg-emerald-400' : 'bg-slate-500'}`} />
          {dbOk ? 'Connected' : 'Offline'}
        </span>
      </div>
    </div>
  );
}
