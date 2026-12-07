import { Cpu, Database, Layers, Server } from 'lucide-react';

export default function AboutProject() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">About PropertyWise</h2>
        <p className="text-sm text-slate-500 mt-1">
          Bengaluru House Price Prediction System — Architecture, Methodology, and Scope.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-4 text-sm text-slate-600 leading-relaxed">
        <h3 className="text-base font-semibold text-slate-900">Project Objective</h3>
        <p>
          PropertyWise is an end-to-end Machine Learning and full-stack web application designed to
          estimate residential property prices in Bengaluru, Karnataka. It combines real historical
          housing data with a scikit-learn preprocessing and regression pipeline, served through a
          Flask REST API, persisted in MongoDB Atlas, and visualized in a responsive React
          dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ArchCard
          icon={Cpu}
          title="Machine Learning Pipeline"
          desc="Scikit-learn ColumnTransformer with median imputation, StandardScaler, OneHotEncoder, leak-free sqft_per_bhk engineering, and 5-model GridSearchCV comparison serialized via Joblib."
        />
        <ArchCard
          icon={Server}
          title="Flask REST API"
          desc="Modular routes, input validation, CORS configuration, and singleton model loading so predictions execute in milliseconds without retraining."
        />
        <ArchCard
          icon={Layers}
          title="React + Tailwind Frontend"
          desc="Built with Vite, React Router, Recharts, and Lucide icons. Separates historical dataset benchmarks from user-generated prediction records."
        />
        <ArchCard
          icon={Database}
          title="MongoDB Atlas Persistence"
          desc="Stores user predictions with timestamps and supports viewing or deleting records, with graceful fallback so ML predictions continue working if the database is offline."
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-3 text-sm text-slate-600">
        <h3 className="text-base font-semibold text-slate-900">Known Limitations</h3>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Estimates are derived from historical Bengaluru housing listings and do not reflect
            real-time market fluctuations, micro-street amenities, or interior furnishing quality.
          </li>
          <li>
            Rare localities with 10 or fewer historical records are grouped into the{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">Other</code> category to
            prevent overfitting.
          </li>
        </ul>
      </div>
    </div>
  );
}

function ArchCard({ icon: Icon, title, desc }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-2">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
    </div>
  );
}
