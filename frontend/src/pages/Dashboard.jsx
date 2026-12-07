import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Calculator,
  Database,
  IndianRupee,
  MapPin,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartTooltip from '../components/ChartTooltip';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

export default function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [analyticsRes, historyRes] = await Promise.all([
          api.getAnalytics(),
          api.getHistory(8),
        ]);
        if (!active) return;
        setAnalytics(analyticsRes);
        setHistoryData(historyRes);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard data');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-slate-900/10 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const overview = analytics?.dataset_overview || {};
  const userStats = historyData?.stats || {};
  const dbAvailable = historyData?.db_available;
  const recentItems = historyData?.items || [];
  const topUserLocalities = userStats.top_localities || [];
  const topDatasetLocalities = (analytics?.locality_stats || [])
    .filter((l) => l.location !== 'Other')
    .slice(0, 6);
  const areaTypeSummary = analytics?.area_type_summary || [];

  return (
    <div className="space-y-8">
      {/* Executive Midnight Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1324] via-[#121E36] to-[#0E2923] text-white p-6 sm:p-8 shadow-card">
        <div className="absolute inset-0 bg-arch-grid opacity-80 pointer-events-none" />
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-semibold tracking-wide uppercase">
              <Sparkles className="w-3 h-3" />
              Bengaluru Residential Intelligence · {overview.unique_locations || 216} Localities
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Data-Driven Property Valuation for Bengaluru
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Powered by a leak-free Gradient Boosting pipeline trained on{' '}
              <span className="text-white font-semibold tabular-nums">
                {overview.total_records?.toLocaleString('en-IN') || '11,970'}
              </span>{' '}
              verified Bengaluru housing records. Compare historical micro-markets or generate an
              instant INR valuation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/predict"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-all duration-150 active:scale-[0.98] shadow-[0_4px_16px_rgba(16,185,129,0.35)]"
            >
              <Calculator className="w-4 h-4" />
              Estimate Property Price
            </Link>
            <Link
              to="/insights"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium transition-colors"
            >
              Explore Localities
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 1: User-Generated Prediction Statistics */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            User Prediction Activity (MongoDB)
          </h3>
          {!dbAvailable && (
            <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 rounded-full">
              MongoDB Offline — Showing 0 saved records
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            className="animate-fade-up stagger-1"
            title="Total Predictions"
            value={dbAvailable ? userStats.total_predictions ?? 0 : '0'}
            subtitle="Saved user valuations"
            icon={Calculator}
            accent
          />
          <StatCard
            className="animate-fade-up stagger-2"
            title="Avg Predicted Price"
            value={
              dbAvailable && userStats.avg_predicted_price_lakhs != null
                ? `₹${userStats.avg_predicted_price_lakhs} L`
                : '—'
            }
            subtitle="Across saved predictions"
            icon={IndianRupee}
          />
          <StatCard
            className="animate-fade-up stagger-3"
            title="Top Searched Locality"
            value={topUserLocalities[0]?.location || '—'}
            subtitle={
              topUserLocalities[0]
                ? `${topUserLocalities[0].count} prediction(s)`
                : 'No searches recorded yet'
            }
            icon={MapPin}
          />
          <StatCard
            className="animate-fade-up stagger-4"
            title="Database Status"
            value={dbAvailable ? 'Connected' : 'Offline'}
            subtitle={dbAvailable ? 'MongoDB Atlas active' : 'ML engine active'}
            icon={Database}
            badge={dbAvailable ? 'Live' : null}
          />
        </div>
      </section>

      {/* Section 2: Historical Dataset Statistics */}
      <section className="space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-slate-700" />
          Historical Dataset Benchmarks (Bengaluru_House_Data.csv)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Cleaned Listings"
            value={overview.total_records?.toLocaleString('en-IN') || '—'}
            subtitle="Verified dataset records"
            icon={Building2}
          />
          <StatCard
            title="Supported Localities"
            value={overview.unique_locations || '—'}
            subtitle="Normalized micro-markets"
            icon={MapPin}
          />
          <StatCard
            title="Dataset Median Price"
            value={overview.median_price_lakhs ? `₹${overview.median_price_lakhs} L` : '—'}
            subtitle={`Mean: ₹${overview.avg_price_lakhs || '—'} L`}
            icon={IndianRupee}
          />
          <StatCard
            title="Avg Price / Sq.Ft."
            value={
              overview.avg_price_per_sqft
                ? `₹${Math.round(overview.avg_price_per_sqft).toLocaleString('en-IN')}`
                : '—'
            }
            subtitle={`Avg area: ${overview.avg_total_sqft || '—'} sq.ft.`}
            icon={TrendingUp}
          />
        </div>
      </section>

      {/* Charts Row with Gradient Fills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-[#0B1324]">
              Historical Price Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Property count across INR Lakhs brackets (dataset)
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.price_distribution || []}>
                <defs>
                  <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0B1324" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#334155" stopOpacity={0.75} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                  content={
                    <ChartTooltip
                      valueFormatter={(v) => `${Number(v).toLocaleString('en-IN')} listings`}
                    />
                  }
                />
                <Bar dataKey="count" name="Properties" fill="url(#navyGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-[#0B1324]">
              Median Price by BHK Configuration
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical dataset median price (INR Lakhs) for 1–6 BHK
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.bhk_summary || []}>
                <defs>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#047857" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="bhk"
                  tickFormatter={(v) => `${v} BHK`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(16, 185, 129, 0.06)' }}
                  content={
                    <ChartTooltip
                      labelFormatter={(l) => `${l} BHK`}
                      valueFormatter={(v) => `₹${v} Lakhs`}
                    />
                  }
                />
                <Bar
                  dataKey="median_price_lakhs"
                  name="Median Price"
                  fill="url(#emeraldGrad)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Area Type Strip */}
      {areaTypeSummary.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#0B1324]">
              Historical Averages by Area Type
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dataset breakdown across Super built-up, Built-up, Plot, and Carpet areas
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {areaTypeSummary.map((item) => (
              <div
                key={item.area_type}
                className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 hover:border-emerald-300/80 transition-colors p-4 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0B1324] truncate">
                    {item.area_type}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {item.count.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold text-[#0B1324] tabular-nums">
                    ₹{item.avg_price_lakhs} L
                  </span>
                  <span className="text-xs text-emerald-700 font-semibold tabular-nums">
                    ₹{Math.round(item.avg_price_per_sqft).toLocaleString('en-IN')}/sq.ft.
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Cards: Top Localities & Recent Predictions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0B1324]">
                Most Active Dataset Localities
              </h3>
              <p className="text-xs text-slate-500">Click any locality to estimate a property</p>
            </div>
            <Link
              to="/insights"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {topDatasetLocalities.map((loc) => (
              <Link
                key={loc.location}
                to={`/predict?location=${encodeURIComponent(loc.location)}`}
                className="py-3 px-2.5 -mx-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-sm transition-colors group"
              >
                <div>
                  <p className="font-semibold text-[#0B1324] group-hover:text-emerald-700 transition-colors">
                    {loc.location}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {loc.listing_count} historical listings
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold text-[#0B1324]">₹{loc.avg_price_lakhs} L</p>
                  <p className="text-xs text-emerald-700 font-medium">
                    ₹{Math.round(loc.avg_price_per_sqft).toLocaleString('en-IN')}/sq.ft.
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0B1324]">Recent Prediction Activity</h3>
              <p className="text-xs text-slate-500">Latest user estimates saved to MongoDB</p>
            </div>
            <Link
              to="/history"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              Full history <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 space-y-3">
              <p>
                {dbAvailable
                  ? 'No predictions saved yet. Try estimating a property price!'
                  : 'MongoDB is currently offline. Predictions will appear here once connected.'}
              </p>
              <Link
                to="/predict"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Open Price Predictor <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentItems.slice(0, 6).map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#0B1324]">{item.input?.location}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.input?.bhk} BHK · {item.input?.total_sqft} sq.ft.
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-emerald-700">{item.formatted_price}</p>
                    <p className="text-[11px] text-slate-400">
                      {item.timestamp ? new Date(item.timestamp).toLocaleDateString('en-IN') : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
