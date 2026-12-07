export default function ChartTooltip({ active, payload, label, valueFormatter, labelFormatter }) {
  if (!active || !payload || payload.length === 0) return null;

  const displayLabel = labelFormatter ? labelFormatter(label) : label;

  return (
    <div className="bg-slate-900 text-white rounded-lg shadow-lg border border-slate-700/80 px-3.5 py-2.5 text-xs">
      {displayLabel !== undefined && displayLabel !== '' && (
        <p className="font-semibold text-slate-100 mb-1.5">{displayLabel}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-slate-300 flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || '#10b981' }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-white">
              {valueFormatter ? valueFormatter(entry.value, entry.name) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
