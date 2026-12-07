# Academic Project Report
## Bengaluru House Price Prediction System (PropertyWise)

---

### 1. Abstract
Rapid urbanization and infrastructure expansion in Bengaluru have created significant price variance across micro-markets. This project presents **PropertyWise**, an end-to-end Machine Learning and full-stack web application for estimating residential property prices in Bengaluru, Karnataka, India. Using the real-world `Bengaluru_House_Data.csv` dataset (13,320 raw records), we implement a leak-free preprocessing and feature engineering pipeline, benchmark five regression algorithms using 5-fold cross-validation and `GridSearchCV`, and deploy the best-performing **Gradient Boosting Regressor** pipeline (Test MAE: 33.41 Lakhs, Test RMSE: 93.64 Lakhs, Test R²: 0.5108 on 2,394 untouched test records) behind a Flask REST API, MongoDB Atlas persistence layer, and React + Tailwind CSS dashboard.

---

### 2. Introduction
Accurate residential property valuation is essential for homebuyers, real estate analysts, and financial institutions. Traditional manual appraisals are slow and subjective. Machine Learning regression models can learn non-linear relationships between locality, total area, room configuration, and property price from historical transaction/listing data, delivering instant, reproducible estimates through a modern web interface.

---

### 3. Problem Statement
Given a property's structural attributes (`total_sqft`, `bhk`, `bath`, `balcony`, `area_type`) and Bengaluru locality (`location`), predict its residential market price in Indian Rupees (INR Lakhs), while:
1. Handling messy real-world inputs (range strings like `"2100 - 2850"`, mixed area units, missing values, and rare localities).
2. Preventing target leakage during feature engineering and outlier handling.
3. Serving predictions in real time via a REST API with optional cloud persistence.

---

### 4. Objectives
- Clean and preprocess raw Bengaluru housing data without arbitrary deletion or target leakage.
- Compare five regression models (Linear, Ridge, Decision Tree, Random Forest, Gradient Boosting) using MAE, RMSE, and R².
- Serialize the complete preprocessing + model pipeline using Joblib.
- Build a modular Flask REST API with input validation and graceful MongoDB Atlas fallback.
- Build a responsive, minimalist React SaaS frontend with analytics, prediction, history, and model transparency modules.

---

### 5. Literature Review
Prior real estate valuation studies demonstrate that hedonic pricing models (Linear and Ridge Regression) provide interpretable baselines but struggle with non-linear spatial interactions across urban micro-markets. Ensemble tree methods—specifically Random Forest and Gradient Boosting Regressors—consistently outperform linear baselines on tabular housing datasets by capturing non-linear interactions between floor area, bedroom density (`sqft_per_bhk`), and locality premiums.

---

### 6. Dataset Description
- **Source:** `Bengaluru_House_Data.csv` (13,320 raw rows, 9 columns).
- **Raw Columns:** `area_type`, `availability`, `location`, `size`, `society`, `total_sqft`, `bath`, `balcony`, `price` (target, in INR Lakhs).
- **Missingness & Cleaning Summary (`ml/artifacts/preprocessing_report.json`):**
  - Exact duplicates removed: **529**
  - Rows dropped due to missing core fields (`location`, `size`, `total_sqft`, `bath`, `price`): **74**
  - `balcony` missing values (609 raw) imputed with median; `society` (5,502 missing) and `availability` dropped.
  - Physical sanity filtering (`total_sqft / bhk >= 300`, `bath <= bhk + 2`, `1 <= bhk <= 16`): **747** unrealistic records removed.
  - Rare locations (<= 10 occurrences) grouped into `"Other"`, yielding **216** unique localities and **11,970** cleaned records.

---

### 7. System Architecture
The system follows a three-tier decoupled architecture:
1. **Offline ML Layer (`ml/`):** Data cleaning, EDA plot generation (`matplotlib`, `seaborn`), `ColumnTransformer` preprocessing, 5-model `GridSearchCV` training, and Joblib artifact export.
2. **Backend API Layer (`backend/`):** Flask application loading `best_model_pipeline.joblib` once at startup, exposing `/api/health`, `/api/locations`, `/api/predict`, `/api/analytics`, `/api/model-info`, `/api/history`, and `/api/history/<id>`, with PyMongo persistence.
3. **Frontend Layer (`frontend/`):** React 18 + Vite + Tailwind CSS + Recharts SPA communicating with Flask over JSON/REST.

---

### 8. Methodology & Leakage Prevention
- **Feature Engineering:** `FeatureEngineer` computes `sqft_per_bhk = total_sqft / bhk` strictly from input features (no target `price` used).
- **Train/Test Split First:** Data is split 80/20 (`random_state=42`) into 9,576 training rows and 2,394 test rows **before** any price-based outlier filtering.
- **Training-Only Outlier Filtering:** Extreme `price_per_sqft` outliers (outside mean ± 1.5 SD per location) are removed **only** from the training set (736 rows removed -> 8,840 training rows), leaving the 2,394 test rows completely untouched for honest generalization evaluation.
- **Preprocessing Pipeline:** `SimpleImputer` + `StandardScaler` for numeric features (`total_sqft`, `bhk`, `bath`, `balcony`, `sqft_per_bhk`) and `OneHotEncoder(handle_unknown="ignore")` for categorical features (`location`, `area_type`).

---

### 9. Algorithms Used
1. **Linear Regression** (OLS baseline)
2. **Ridge Regression** (L2-regularized linear model, tuned `alpha`)
3. **Decision Tree Regressor** (tuned `max_depth`, `min_samples_leaf`)
4. **Random Forest Regressor** (bagged ensemble, tuned `n_estimators`, `max_depth`, `min_samples_leaf`)
5. **Gradient Boosting Regressor** (boosted tree ensemble, tuned `n_estimators`, `learning_rate`, `max_depth`)

---

### 10. Model Evaluation & Results
| Model | Best Hyperparameters | 5-Fold CV RMSE (L) | Test MAE (L) | Test RMSE (L) | Test R² |
|---|---|---:|---:|---:|---:|
| Linear Regression | default | 87.7814 | 43.1164 | 101.3997 | 0.4264 |
| Ridge Regression | `alpha=25.0` | 75.6160 | 43.9661 | 105.9931 | 0.3733 |
| Decision Tree Regressor | `max_depth=10, min_samples_leaf=5` | 62.1736 | 35.2394 | 97.0098 | 0.4750 |
| Random Forest Regressor | `n_estimators=160, max_depth=15, min_samples_leaf=4` | 57.0813 | 33.5682 | 93.9399 | 0.5077 |
| **Gradient Boosting Regressor** | `n_estimators=150, learning_rate=0.1, max_depth=3` | **55.6811** | **33.4105** | **93.6429** | **0.5108** |

Top feature importances in the selected Gradient Boosting pipeline: `total_sqft` (0.7568), `sqft_per_bhk` (0.0631), `location_Malleshwaram` (0.0594), `bath` (0.0299), and `location_Rajaji Nagar` (0.0180).

---

### 11. Implementation & Testing
- **ML Pipeline Verification:** `ml/src/train.py`, `ml/src/evaluate.py`, and `ml/src/predict.py` executed cleanly; sample prediction for 3 BHK, 1500 sq.ft. in Whitefield returned ₹83.62 Lakhs (₹5,574.85/sq.ft.).
- **Backend API Tests:** `pytest backend/tests/test_api.py -v` passed **8/8** tests covering health check, supported locations, valid prediction, missing inputs, unrealistic `sqft/bhk` validation, unsupported locality rejection, analytics/model-info endpoints, and graceful MongoDB offline handling.
- **Frontend Build:** `npm run build` compiled the Vite production bundle with zero errors.

---

### 12. Limitations
- Historical dataset does not capture current inflation, micro-street amenities, floor level, or building age.
- Luxury outliers in the untouched test set contribute to higher RMSE relative to MAE (33.41L MAE vs. 93.64L RMSE).

---

### 13. Future Scope
- Incorporate geospatial coordinates (latitude/longitude) and proximity to Bengaluru Metro stations.
- Add periodic retraining pipelines with fresh verified transaction records.
- Support price-range prediction intervals (quantile regression).

---

### 14. Conclusion
PropertyWise demonstrates a complete, leak-free Machine Learning workflow integrated into a production-ready Flask + React + MongoDB web application, providing transparent, data-backed Bengaluru residential property price estimates.

---

### 15. References
1. Scikit-learn Documentation: *Pipelines and Composite Estimators*, *GradientBoostingRegressor*.
2. Bengaluru House Price Dataset (`Bengaluru_House_Data.csv`).
3. Flask, PyMongo, React, Tailwind CSS, and Recharts official documentation.
