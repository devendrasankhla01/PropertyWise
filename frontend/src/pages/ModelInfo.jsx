import { useEffect, useState } from 'react';
import { Award, Cpu, Database, Layers } from 'lucide-react';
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

const METRIC_OPTIONS = [
  { key: 'r2', label: 'Test R²', color: '#0f172a', domain: [0, 1] },
  { key: 'rmse', label: 'Test RMSE (L)', color: '#059669', domain: [0, 'auto'] },
  { key: 'mae', label: 'Test MAE (L)', color: '#334155', domain: [0, 'auto'] },
];

export default function ModelInfo() {
  const [info, setInfo] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState('r2');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await api.getModelInfo();
        if (active) setInfo(data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load model information');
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
        <div className="h-8 w-64 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
        <div className="h-72 bg-white rounded-xl border border-slate-200" />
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

  const dataset = info?.dataset || {};
  const models = info?.models || [];
  const bestModel = models.find((m) => m.model_name === info?.best_model);
  const featureImportance = (info?.feature_importance || []).slice(0, 10);

  const chartModels = models.map((m) => ({
    name: m.model_name.replace(' Regressor', '').replace(' Regression', ''),
    r2: m.test_metrics?.r2 ?? 0,
    rmse: m.test_metrics?.rmse ?? 0,
    mae: m.test_metrics?.mae ?? 0,
  }));

  const activeMetric = METRIC_OPTIONS.find((m) => m.key === selectedMetric) || METRIC_OPTIONS[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Model Information & Evaluation
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Genuine training, 5-fold cross-validation, and held-out test metrics from the ML pipeline.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Best Model"
          value={info?.best_model?.replace(' Regressor', '') || '—'}
          subtitle="Selected by test R² & RMSE"
          icon={Award}
          badge="Active"
          accent
        />
        <StatCard
          title="Test R² Score"
          value={bestModel?.test_metrics?.r2 ?? '—'}
          subtitle="Explained variance on test set"
          icon={Cpu}
        />
        <StatCard
          title="Test RMSE / MAE"
          value={
            bestModel
              ? `${bestModel.test_metrics.rmse}L / ${bestModel.test_metrics.mae}L`
              : '—'
          }
          subtitle="Prediction error in INR Lakhs"
          icon={Layers}
        />
        <StatCard
          title="Train / Test Split"
          value={`${dataset.train_rows_used || 0} / ${dataset.test_rows || 0}`}
          subtitle={`From ${dataset.raw_rows || 0} raw rows`}
          icon={Database}
        />
      </div>

      {/* Model Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            5-Algorithm Benchmark (5-Fold CV & 20% Untouched Test Split)
          </h3>
          <span className="text-[11px] text-slate-500">
            Zero target leakage: test split excluded from outlier filtering
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Algorithm</th>
                <th className="px-4 py-3 text-right">CV RMSE (L)</th>
                <th className="px-4 py-3 text-right">Test MAE (L)</th>
                <th className="px-4 py-3 text-right">Test RMSE (L)</th>
                <th className="px-4 py-3 text-right">Test R²</th>
                <th className="px-4 py-3">Best Hyperparameters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {models.map((m) => {
                const isBest = m.model_name === info?.best_model;
                return (
                  <tr
                    key={m.model_name}
                    className={isBest ? 'bg-emerald-50/50' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 flex items-center gap-2">
                      {m.model_name}
                      {isBest && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{m.cv_rmse}</td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {m.test_metrics?.mae}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {m.test_metrics?.rmse}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {m.test_metrics?.r2}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 font-mono">
                      {Object.keys(m.best_params || {}).length > 0
                        ? JSON.stringify(m.best_params)
                        : 'default'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts: Interactive Metric Comparison & Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Model Metric Comparison</h3>
              <p className="text-xs text-slate-500">Switch metric to compare held-out test scores</p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedMetric(opt.key)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    selectedMetric === opt.key
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartModels}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={activeMetric.domain} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey={activeMetric.key}
                  name={activeMetric.label}
                  fill={activeMetric.color}
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            Top Feature Importances ({info?.best_model})
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Most influential features in the production pipeline
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featureImportance} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={130}
                  tick={{ fontSize: 10, fill: '#475569' }}
                />
                <Tooltip
                  content={
                    <ChartTooltip
                      valueFormatter={(v) => `${(Number(v) * 100).toFixed(2)}%`}
                    />
                  }
                />
                <Bar
                  dataKey="importance"
                  name="Importance"
                  fill="#059669"
                  radius={[0, 5, 5, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Features Used */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 text-sm space-y-2">
        <h3 className="font-semibold text-slate-900">Pipeline Features & Leakage Prevention</h3>
        <p className="text-slate-600">
          <strong>Input Features:</strong> {(dataset.features || []).join(', ')}
        </p>
        <p className="text-slate-600">
          <strong>Engineered Features:</strong> {(dataset.engineered_features || []).join(', ')}{' '}
          (computed strictly from inputs without target price).
        </p>
      </div>
    </div>
  );
}
