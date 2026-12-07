# Deployment Guide — PropertyWise

This guide explains how to deploy the **Bengaluru House Price Prediction System** using:
- **MongoDB Atlas** (Database)
- **Render** (Flask REST API Backend)
- **Vercel** (React + Vite Frontend)

---

## 1. MongoDB Atlas Setup

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow access from Render's outbound IPs (or `0.0.0.0/0` for cloud PaaS testing).
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```

> **Note:** The prediction engine continues to function even if MongoDB Atlas is unavailable; prediction history and user statistics will simply report offline status.

---

## 2. Backend Deployment on Render

A `render.yaml` Blueprint is included at the repository root.

1. Push your repository to GitHub.
2. In Render, choose **New + → Blueprint** (or **Web Service** pointing to `backend/`).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
4. Set Environment Variables in Render:
   - `FLASK_ENV=production`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `MONGO_DB_NAME=propertywise`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
5. Verify deployment by visiting `https://<your-render-service>.onrender.com/api/health`.

---

## 3. Frontend Deployment on Vercel

A `frontend/vercel.json` SPA rewrite configuration is included.

1. In Vercel, import the repository and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Set Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
4. Deploy and update `CORS_ORIGINS` on Render if your Vercel domain changes.
