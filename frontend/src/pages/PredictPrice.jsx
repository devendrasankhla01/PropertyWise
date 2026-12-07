import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Calculator, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import LocalityCombobox from '../components/LocalityCombobox';
import PriceResultCard from '../components/PriceResultCard';
import { api } from '../services/api';

const INITIAL_FORM = {
  location: '',
  area_type: 'Super built-up  Area',
  total_sqft: '1400',
  bhk: '3',
  bath: '2',
  balcony: '1',
};

const QUICK_PRESETS = [
  {
    label: '2 BHK · Whitefield',
    values: { location: 'Whitefield', area_type: 'Super built-up  Area', total_sqft: '1150', bhk: '2', bath: '2', balcony: '1' },
  },
  {
    label: '3 BHK · Indira Nagar',
    values: { location: 'Indira Nagar', area_type: 'Super built-up  Area', total_sqft: '1850', bhk: '3', bath: '3', balcony: '2' },
  },
  {
    label: '4 BHK · Sarjapur Road',
    values: { location: 'Sarjapur  Road', area_type: 'Plot  Area', total_sqft: '2800', bhk: '4', bath: '4', balcony: '2' },
  },
];

const BHK_PILLS = [1, 2, 3, 4, 5];
const BATH_PILLS = [1, 2, 3, 4, 5];
const BALCONY_PILLS = [0, 1, 2, 3];

export default function PredictPrice() {
  const [searchParams] = useSearchParams();
  const [locations, setLocations] = useState([]);
  const [areaTypes, setAreaTypes] = useState([]);
  const [localityStatsMap, setLocalityStatsMap] = useState({});
  const [form, setForm] = useState(INITIAL_FORM);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const [locData, analyticsData] = await Promise.all([
          api.getLocations(),
          api.getAnalytics().catch(() => null),
        ]);
        if (!active) return;

        const locs = locData.locations || [];
        const areas = locData.area_types || [];
        setLocations(locs);
        setAreaTypes(areas);

        if (analyticsData?.locality_stats) {
          const map = {};
          for (const item of analyticsData.locality_stats) {
            map[item.location] = item;
          }
          setLocalityStatsMap(map);
        }

        const paramLoc = searchParams.get('location');
        const paramSqft = searchParams.get('total_sqft');
        const paramBhk = searchParams.get('bhk');
        const paramBath = searchParams.get('bath');
        const paramBalcony = searchParams.get('balcony');

        setForm((prev) => ({
          ...prev,
          location:
            paramLoc && locs.includes(paramLoc)
              ? paramLoc
              : locs.includes('Whitefield')
              ? 'Whitefield'
              : locs[0] || '',
          area_type: areas.includes('Super built-up  Area')
            ? 'Super built-up  Area'
            : areas[0] || '',
          total_sqft: paramSqft || prev.total_sqft,
          bhk: paramBhk || prev.bhk,
          bath: paramBath || prev.bath,
          balcony: paramBalcony || prev.balcony,
        }));
      } catch (err) {
        if (active) setError(err.message || 'Failed to load supported locations');
      } finally {
        if (active) setLoadingMeta(false);
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const setField = (name, val) => {
    setForm((prev) => ({ ...prev, [name]: String(val) }));
    if (error) setError('');
  };

  const applyPreset = (preset) => {
    const validLoc = locations.includes(preset.values.location)
      ? preset.values.location
      : form.location;
    setForm({ ...preset.values, location: validLoc });
    setError('');
  };

  const sqftPerBhk = useMemo(() => {
    const sqft = Number(form.total_sqft);
    const bhk = Number(form.bhk);
    if (!Number.isFinite(sqft) || !Number.isFinite(bhk) || bhk <= 0) return null;
    return Math.round(sqft / bhk);
  }, [form.total_sqft, form.bhk]);

  const validateForm = () => {
    if (!form.location) return 'Please select a Bengaluru locality.';
    const sqft = Number(form.total_sqft);
    const bhk = Number(form.bhk);
    const bath = Number(form.bath);
    const balcony = Number(form.balcony);

    if (!Number.isFinite(sqft) || sqft < 300 || sqft > 50000) {
      return 'Total area must be between 300 and 50,000 sq.ft.';
    }
    if (!Number.isInteger(bhk) || bhk < 1 || bhk > 16) {
      return 'BHK must be a whole number between 1 and 16.';
    }
    if (!Number.isInteger(bath) || bath < 1 || bath > 16) {
      return 'Bathrooms must be a whole number between 1 and 16.';
    }
    if (!Number.isInteger(balcony) || balcony < 0 || balcony > 10) {
      return 'Balconies must be a whole number between 0 and 10.';
    }
    if (sqft / bhk < 300) {
      return `Area per bedroom (${Math.round(sqft / bhk)} sq.ft.) is below the 300 sq.ft. minimum.`;
    }
    if (bath > bhk + 2) {
      return `Bathrooms (${bath}) cannot exceed BHK + 2 (${bhk + 2}).`;
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationMsg = validateForm();
    if (validationMsg) {
      setError(validationMsg);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        location: form.location,
        area_type: form.area_type,
        total_sqft: Number(form.total_sqft),
        bhk: Number(form.bhk),
        bath: Number(form.bath),
        balcony: Number(form.balcony),
      };
      const res = await api.predictPrice(payload);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Prediction request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const resultBenchmark = result?.input?.location
    ? localityStatsMap[result.input.location]
    : null;

  const sliderVal = Math.min(6000, Math.max(300, Number(form.total_sqft) || 300));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0B1324] tracking-tight">
            Predict Property Price
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Configure property specifications to generate an ML-based valuation in INR.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-emerald-600" /> Quick Presets:
          </span>
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={loadingMeta}
              onClick={() => applyPreset(preset)}
              className="px-3 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-800 hover:bg-emerald-50/70 transition-all active:scale-[0.97] shadow-2xs"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-5"
        >
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700 flex items-start gap-2 animate-scale-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bengaluru Locality
            </label>
            <LocalityCombobox
              locations={locations}
              value={form.location}
              disabled={loadingMeta}
              onChange={(loc) => setField('location', loc)}
            />
          </div>

          <div>
            <label htmlFor="area_type" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Area Type
            </label>
            <select
              id="area_type"
              name="area_type"
              value={form.area_type}
              onChange={handleChange}
              disabled={loadingMeta}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1324] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
            >
              {areaTypes.map((at) => (
                <option key={at} value={at}>
                  {at}
                </option>
              ))}
            </select>
          </div>

          {/* Total Area Slider + Input */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="total_sqft" className="block text-xs font-semibold text-slate-700">
                Total Area (sq.ft.)
              </label>
              {sqftPerBhk !== null && (
                <span
                  className={`text-[11px] font-semibold tabular-nums px-2.5 py-0.5 rounded-full ${
                    sqftPerBhk < 300
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                  }`}
                >
                  {sqftPerBhk} sq.ft. / BHK
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min="300"
                max="6000"
                step="50"
                value={sliderVal}
                onChange={(e) => setField('total_sqft', e.target.value)}
                className="premium-slider flex-1"
                aria-label="Total area slider"
              />
              <input
                id="total_sqft"
                name="total_sqft"
                type="number"
                min="300"
                max="50000"
                step="1"
                value={form.total_sqft}
                onChange={handleChange}
                required
                className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-[#0B1324] text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Segmented Pill Selectors */}
          <PillSelector
            label="Bedrooms (BHK)"
            options={BHK_PILLS}
            value={Number(form.bhk)}
            onSelect={(v) => setField('bhk', v)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PillSelector
              label="Bathrooms"
              options={BATH_PILLS}
              value={Number(form.bath)}
              onSelect={(v) => setField('bath', v)}
            />
            <PillSelector
              label="Balconies"
              options={BALCONY_PILLS}
              value={Number(form.balcony)}
              onSelect={(v) => setField('balcony', v)}
            />
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={submitting || loadingMeta}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1324] to-[#162544] hover:from-[#13203B] hover:to-[#1E325C] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60 transition-all active:scale-[0.98] shadow-[0_4px_14px_rgba(11,19,36,0.2)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  Calculating Valuation...
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4 text-emerald-400" />
                  Estimate Property Price
                </>
              )}
            </button>
            {result && (
              <button
                type="button"
                onClick={() => setResult(null)}
                className="p-3 rounded-xl border border-slate-200 text-slate-500 hover:text-[#0B1324] hover:bg-slate-50 transition-colors"
                title="Clear result"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        {/* Result Panel */}
        <div className="lg:col-span-7">
          {result ? (
            <div key={result.timestamp} className="animate-scale-in">
              <PriceResultCard result={result} localityBenchmark={resultBenchmark} />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300/90 p-12 text-center shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-100 to-emerald-50 border border-slate-200/80 text-emerald-700 flex items-center justify-center mx-auto mb-4">
                <Calculator className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#0B1324]">
                Ready for Valuation
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                Search for any of 216 Bengaluru localities, adjust the area slider and room pills,
                and submit to view the ML price estimate alongside historical locality benchmarks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PillSelector({ label, options, value, onSelect }) {
  return (
    <div>
      <span className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</span>
      <div className="grid grid-flow-col auto-cols-fr gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(opt)}
              className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-all duration-150 ${
                active
                  ? 'bg-[#0B1324] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1324] hover:bg-white/60'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
