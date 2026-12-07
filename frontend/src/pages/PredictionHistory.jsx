import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calculator,
  Eye,
  History as HistoryIcon,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api';

export default function PredictionHistory() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getHistory(50);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load prediction history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await api.deleteHistoryItem(id);
      setData((prev) => ({
        ...prev,
        items: (prev?.items || []).filter((item) => item.id !== id),
      }));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      setError(err.message || 'Failed to delete prediction record');
    } finally {
      setDeletingId('');
    }
  };

  const items = data?.items || [];
  const dbAvailable = data?.db_available;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.input?.location?.toLowerCase().includes(q));
  }, [items, search]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-64 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Prediction History
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Saved property valuations stored in MongoDB Atlas.
          </p>
        </div>
        <Link
          to="/predict"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors self-start sm:self-auto"
        >
          <Calculator className="w-4 h-4 text-emerald-400" />
          New Valuation
        </Link>
      </div>

      {!dbAvailable && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-800">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-medium">MongoDB is currently unavailable</p>
            <p className="text-xs mt-1 text-amber-700">
              {data?.message ||
                'Configure MONGO_URI in backend/.env to persist and view prediction history. The ML prediction engine continues to work normally.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter history by locality..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
          />
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <HistoryIcon className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            {items.length === 0 ? 'No Saved Predictions' : `No records matching "${search}"`}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {dbAvailable
              ? 'Predictions you generate on the Predict Price page will appear here.'
              : 'Connect MongoDB to store and review prediction records.'}
          </p>
          {items.length === 0 && (
            <Link
              to="/predict"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 pt-1"
            >
              Generate your first valuation →
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Locality</th>
                  <th className="px-4 py-3">Config</th>
                  <th className="px-4 py-3 text-right">Area (sq.ft.)</th>
                  <th className="px-4 py-3 text-right">Estimated Price</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {item.timestamp ? new Date(item.timestamp).toLocaleString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.input?.location}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.input?.bhk} BHK · {item.input?.bath} Bath
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {item.input?.total_sqft}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {item.formatted_price}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 mr-1"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Prediction Details</h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-slate-900 text-white p-4">
              <p className="text-[11px] text-emerald-400 uppercase tracking-wider font-semibold">
                Estimated Price
              </p>
              <p className="text-2xl font-bold mt-1 tabular-nums">{selectedItem.formatted_price}</p>
              <p className="text-xs text-slate-300 mt-1 tabular-nums">
                ₹{Math.round(selectedItem.price_per_sqft || 0).toLocaleString('en-IN')} / sq.ft.
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
              <div>
                <dt className="text-xs text-slate-500">Locality</dt>
                <dd className="font-medium text-slate-900">{selectedItem.input?.location}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Area Type</dt>
                <dd className="font-medium text-slate-900">{selectedItem.input?.area_type}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Total Area</dt>
                <dd className="font-medium text-slate-900">{selectedItem.input?.total_sqft} sq.ft.</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">BHK / Bath / Balcony</dt>
                <dd className="font-medium text-slate-900">
                  {selectedItem.input?.bhk} / {selectedItem.input?.bath} /{' '}
                  {selectedItem.input?.balcony}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Model Used</dt>
                <dd className="font-medium text-slate-900">{selectedItem.model_used}</dd>
              </div>
            </dl>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <Link
                to={`/predict?location=${encodeURIComponent(selectedItem.input?.location || '')}&total_sqft=${selectedItem.input?.total_sqft || ''}&bhk=${selectedItem.input?.bhk || ''}&bath=${selectedItem.input?.bath || ''}&balcony=${selectedItem.input?.balcony ?? ''}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
              >
                <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                Re-run in Predictor
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
