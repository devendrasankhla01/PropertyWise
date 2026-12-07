import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import AboutProject from './pages/AboutProject';
import Dashboard from './pages/Dashboard';
import LocationInsights from './pages/LocationInsights';
import ModelInfo from './pages/ModelInfo';
import PredictPrice from './pages/PredictPrice';
import PredictionHistory from './pages/PredictionHistory';
import { api } from './services/api';

export default function App() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth({ model_loaded: false, database: { connected: false } }));
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout health={health} />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/predict" element={<PredictPrice />} />
          <Route path="/insights" element={<LocationInsights />} />
          <Route path="/history" element={<PredictionHistory />} />
          <Route path="/model" element={<ModelInfo />} />
          <Route path="/about" element={<AboutProject />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
