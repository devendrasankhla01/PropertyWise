import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Calculator, MapPin, Search, X } from 'lucide-react';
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
import { api } from '../services/api';

export default function LocationInsights() {
  const [analytics, setAnalytics] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('listing_count');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await api.getAnalytics();
        if (active) setAnalytics(data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load location insights');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredLocalities = useMemo(() => {
    const list = analytics?.locality_stats || [];
    const q = search.trim().toLowerCase();
    const filtered = q ? list.filter((l) => l.location.toLowerCase().includes(q)) : list;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'location') {
        return sortAsc
          ? a.location.localeCompare(b.location)
          : b.location.localeCompare(a.location);
      }
      const diff = (a[sortBy] ?? 0) - (b[sortBy] ?? 0);
      return sortAsc ? diff : -diff;
    });
  }, [analytics, search, sortBy, sortAsc]);

  const chartData = useMemo(() => {
    return filteredLocalities.filter((l) => l.location !== 'Other').slice(0, 12);
  }, [filteredLocalities]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(col);
      setSortAsc(col === 'location');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-72 bg-white rounded-xl border border-slate-200" />
        <div className="h-64 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Location Insights
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Historical dataset statistics across Bengaluru localities (not live market listings).
          </p>
        </div>
        <span className="text-xs font-medium text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full self-start sm:self-auto tabular-nums">
          {analytics?.dataset_overview?.total_records?.toLocaleString('en-IN')} cleaned records
        </span>
      </div>

      {/* Filter Controls */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter by locality name (e.g. Whitefield, Indira Nagar)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="sortBy" className="text-xs font-medium text-slate-500">
            Sort by:
          </label>
          <select
            id="sortBy"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setSortAsc(false);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="listing_count">Listing Volume</option>
            <option value="avg_price_per_sqft">Avg Price / Sq.Ft.</option>
            <option value="avg_price_lakhs">Avg Price (Lakhs)</option>
          </select>
        </div>
      </div>

      {/* Locality Spotlight Card */}
      {selectedLoc && (
        <div className="bg-slate-900 text-white rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-semibold">{selectedLoc.location}</h3>
              <span className="text-xs text-slate-400 tabular-nums">
                ({selectedLoc.listing_count} records)
              </span>
            </div>
            <p className="text-xs text-slate-300 tabular-nums">
              Range: ₹{selectedLoc.min_price_lakhs} L – ₹{selectedLoc.max_price_lakhs} L · Median:
              ₹{selectedLoc.median_price_lakhs} L · Avg Area: {Math.round(selectedLoc.avg_sqft)}{' '}
              sq.ft.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to={`/predict?location=${encodeURIComponent(selectedLoc.location)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
            >
              <Calculator className="w-3.5 h-3.5" />
              Predict in {selectedLoc.location}
            </Link>
            <button
              type="button"
              onClick={() => setSelectedLoc(null)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close spotlight"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Price per Sq.Ft. Comparison Chart */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Average Price per Sq.Ft. Comparison (Top 12 Matching Localities)
          </h3>
          <p className="text-xs text-slate-500">
            Historical dataset mean INR per sq.ft. — click any table row below to inspect details
          </p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="location"
                angle={-25}
                textAnchor="end"
                interval={0}
                height={60}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                content={
                  <ChartTooltip
                    valueFormatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}/sq.ft.`}
                  />
                }
              />
              <Bar
                dataKey="avg_price_per_sqft"
                name="Avg Price/Sq.Ft."
                fill="#059669"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Locality Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <SortableHeader label="Locality" onClick={() => toggleSort('location')} />
                <SortableHeader
                  label="Records"
                  align="right"
                  onClick={() => toggleSort('listing_count')}
                />
                <SortableHeader
                  label="Avg Price (L)"
                  align="right"
                  onClick={() => toggleSort('avg_price_lakhs')}
                />
                <SortableHeader
                  label="Median Price (L)"
                  align="right"
                  onClick={() => toggleSort('median_price_lakhs')}
                />
                <SortableHeader
                  label="Avg ₹/Sq.Ft."
                  align="right"
                  onClick={() => toggleSort('avg_price_per_sqft')}
                />
                <SortableHeader
                  label="Avg Area (sq.ft.)"
                  align="right"
                  onClick={() => toggleSort('avg_sqft')}
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filteredLocalities.map((loc) => {
                const isSelected = selectedLoc?.location === loc.location;
                return (
                  <tr
                    key={loc.location}
                    onClick={() => setSelectedLoc(loc)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{loc.location}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{loc.listing_count}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      ₹{loc.avg_price_lakhs}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      ₹{loc.median_price_lakhs}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-700">
                      ₹{Math.round(loc.avg_price_per_sqft).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {Math.round(loc.avg_sqft).toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
              {filteredLocalities.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No localities match "{search}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SortableHeader({ label, align = 'left', onClick }) {
  return (
    <th className={`px-4 py-3 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1 hover:text-slate-900 transition-colors ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="w-3 h-3 text-slate-400" />
      </button>
    </th>
  );
}
