# PropertyWise — Bengaluru House Price Prediction System

A full-stack Machine Learning web application that predicts residential property prices in Bengaluru, Karnataka, India using scikit-learn, Flask, MongoDB Atlas, and React (Vite + Tailwind CSS).

---

## Features

- **Real ML Prediction Engine:** Trained on the `Bengaluru_House_Data.csv` dataset (13,320 raw listings; 11,970 cleaned records across 216 normalized localities) with zero target leakage.
- **5-Model Benchmark:** Compares Linear Regression, Ridge Regression, Decision Tree, Random Forest, and Gradient Boosting with 5-fold cross-validation and `GridSearchCV` hyperparameter tuning.
- **Dashboard & Location Insights:** Clearly separates historical dataset benchmarks from user-generated prediction activity, with interactive Recharts visualizations and locality filtering.
- **Prediction History (MongoDB Atlas):** Saves valuations with timestamps, supports viewing details and deleting records, and falls back gracefully if MongoDB is offline.
- **Model Transparency:** Displays genuine training/test metrics (MAE, RMSE, R²) and feature importances.

---

## Project Structure

```text
PropertyWise/
├── frontend/                  # React + Vite + Tailwind CSS + Recharts
│   ├── src/
│   │   ├── components/        # StatCard, PriceResultCard
│   │   ├── layouts/           # Responsive AppLayout sidebar/drawer
│   │   ├── pages/             # Dashboard, PredictPrice, LocationInsights, PredictionHistory, ModelInfo, AboutProject
│   │   └── services/          # REST API client
│   └── vercel.json
├── backend/                   # Flask REST API
│   ├── app.py
│   ├── config.py
│   ├── routes/api.py
│   ├── services/prediction_service.py
│   ├── models/ml_loader.py
│   ├── database/mongo.py
│   ├── tests/test_api.py
│   └── requirements.txt
├── ml/                        # Offline ML preprocessing, training, evaluation
│   ├── data/raw/              # Bengaluru_House_Data.csv
│   ├── data/processed/        # bengaluru_cleaned.csv
│   ├── src/                   # preprocessing.py, train.py, evaluate.py, predict.py
│   └── artifacts/             # best_model_pipeline.joblib, model_metrics.json, analytics_summary.json, eda/
├── docs/
│   ├── ACADEMIC_REPORT.md
│   └── DEPLOYMENT.md
└── render.yaml
```

---

## Model Performance Summary

Evaluated on 2,394 untouched held-out test records (20% split) after training on 8,840 records:

| Algorithm | 5-Fold CV RMSE (Lakhs) | Test MAE (Lakhs) | Test RMSE (Lakhs) | Test R² |
|---|---:|---:|---:|---:|
| **Gradient Boosting Regressor (Selected)** | **55.6811** | **33.4105** | **93.6429** | **0.5108** |
| Random Forest Regressor | 57.0813 | 33.5682 | 93.9399 | 0.5077 |
| Decision Tree Regressor | 62.1736 | 35.2394 | 97.0098 | 0.4750 |
| Linear Regression | 87.7814 | 43.1164 | 101.3997 | 0.4264 |
| Ridge Regression | 75.6160 | 43.9661 | 105.9931 | 0.3733 |

---

## Local Setup & Installation

### 1. Python Environment & ML Training
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r backend/requirements.txt -r ml/requirements.txt

# Train & evaluate ML pipeline (artifacts are already pre-generated in ml/artifacts/)
python ml/src/train.py
```

### 2. Backend API (Flask)
```bash
cp backend/.env.example backend/.env
# Edit backend/.env to add your MONGO_URI (optional; predictions work without it)
python backend/app.py
```
Backend runs at `http://localhost:5000`.

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (proxying `/api` to `http://localhost:5000`).

### 4. Run Tests
```bash
.venv\Scripts\pytest.exe backend\tests\test_api.py -v
cd frontend && npm run build
```

---

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step instructions for **MongoDB Atlas**, **Render** (backend), and **Vercel** (frontend).
