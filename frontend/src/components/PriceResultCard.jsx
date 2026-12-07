import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

export default function PriceResultCard({ result, localityBenchmark }) {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const {
    formatted_price,
    predicted_price_lakhs,
    predicted_price_inr,
    price_per_sqft,
    input,
    timestamp,
    model_used,
    saved_to_db,
    db_message,
    disclaimer,
  } = result;

  const formattedInr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(predicted_price_inr);

  const formattedPps = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price_per_sqft);

  const formattedDate = timestamp ? new Date(timestamp).toLocaleString('en-IN') : '';

  let ppsDiffPct = null;
  let rangePct = null;
  if (localityBenchmark && localityBenchmark.avg_price_per_sqft > 0) {
    ppsDiffPct =
      ((price_per_sqft - localityBenchmark.avg_price_per_sqft) /
        localityBenchmark.avg_price_per_sqft) *
      100;
    const minP = localityBenchmark.min_price_lakhs;
    const maxP = localityBenchmark.max_price_lakhs;
    if (maxP > minP) {
      rangePct = Math.min(100, Math.max(0, ((predicted_price_lakhs - minP) / (maxP - minP)) * 100));
    }
  }

  const handleCopy = async () => {
    const summary = `PropertyWise Estimate: ${formatted_price} (${formattedPps}/sq.ft.) | ${input?.bhk} BHK, ${input?.total_sqft} sq.ft. in ${input?.location} (${input?.area_type})`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
      {/* Midnight Gradient Valuation Header */}
      <div className="relative overflow-hidden p-6 sm:p-7 bg-gradient-to-br from-[#0B1324] via-[#121E36] to-[#0E2923] text-white">
        <div className="absolute inset-0 bg-arch-grid opacity-70 pointer-events-none" />
        <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              Estimated Property Valuation
            </span>
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-slate-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {formattedDate}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1 rounded-lg transition-colors"
                title="Copy estimate summary"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
              {formatted_price}
            </span>
            <span className="text-sm text-emerald-300/90 font-medium tabular-nums">
              ({predicted_price_lakhs} Lakhs)
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 flex items-center justify-between">
              <span className="text-slate-300 text-xs">Exact INR Estimate</span>
              <span className="font-mono font-semibold text-white tabular-nums">{formattedInr}</span>
            </div>
            <div className="rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 flex items-center justify-between">
              <span className="text-slate-300 text-xs">Estimated Rate / Sq.Ft.</span>
              <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                {formattedPps}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Locality Historical Benchmark Comparison */}
        {localityBenchmark && (
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[#0B1324]">
                  {input?.location} Historical Dataset Benchmark
                </h4>
                <p className="text-[11px] text-slate-500">
                  Based on {localityBenchmark.listing_count} historical records (avg ₹
                  {Math.round(localityBenchmark.avg_price_per_sqft).toLocaleString('en-IN')}/sq.ft.)
                </p>
              </div>
              {ppsDiffPct !== null && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                    ppsDiffPct >= 0
                      ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                  }`}
                >
                  {ppsDiffPct >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {ppsDiffPct >= 0 ? '+' : ''}
                  {ppsDiffPct.toFixed(1)}% vs locality avg
                </span>
              )}
            </div>

            {rangePct !== null && (
              <div className="space-y-1.5">
                <div className="relative h-2.5 rounded-full bg-slate-200/90 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-600 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${rangePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>Min: ₹{localityBenchmark.min_price_lakhs} L</span>
                  <span>Median: ₹{localityBenchmark.median_price_lakhs} L</span>
                  <span>Max: ₹{localityBenchmark.max_price_lakhs} L</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Property Specifications */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Submitted Property Details
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <DetailItem label="Locality" value={input?.location} />
            <DetailItem label="Area Type" value={input?.area_type} />
            <DetailItem label="Total Area" value={`${input?.total_sqft} sq.ft.`} />
            <DetailItem label="Bedrooms" value={`${input?.bhk} BHK`} />
            <DetailItem label="Bathrooms" value={`${input?.bath}`} />
            <DetailItem label="Balconies" value={`${input?.balcony}`} />
          </div>
        </div>

        {/* Footer Metadata & Disclaimer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <span>
            Pipeline: <strong className="font-semibold text-[#0B1324]">{model_used}</strong>
          </span>
          {saved_to_db ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved to prediction history
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <AlertCircle className="w-3.5 h-3.5" />
              Not saved ({db_message || 'MongoDB offline'})
            </span>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 leading-relaxed">
          <strong className="text-[#0B1324]">Disclaimer:</strong> {disclaimer}
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 px-3.5 py-2.5">
      <span className="text-[11px] text-slate-400 font-medium block">{label}</span>
      <span className="font-semibold text-[#0B1324] truncate block mt-0.5 tabular-nums">
        {value}
      </span>
    </div>
  );
}
