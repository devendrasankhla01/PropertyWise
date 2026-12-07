export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  accent = false,
  className = '',
}) {
  return (
    <div
      className={`group relative overflow-hidden bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-slate-300/80 transition-all duration-200 p-5 flex flex-col justify-between ${className}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-200 ${
          accent
            ? 'bg-gradient-to-r from-emerald-500 to-teal-400 opacity-100'
            : 'bg-gradient-to-r from-slate-800 to-emerald-500 opacity-0 group-hover:opacity-100'
        }`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
            {title}
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0B1324] tracking-tight tabular-nums truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
              accent
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                : 'bg-slate-100/90 text-slate-600 group-hover:bg-[#0B1324] group-hover:text-emerald-400'
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {(subtitle || badge) && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{subtitle}</span>
          {badge && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold text-[11px] shrink-0">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
