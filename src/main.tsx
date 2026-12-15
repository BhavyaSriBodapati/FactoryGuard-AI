import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import AppLayout from './components/AppLayout';
import EntryScreen from './entry/EntryScreen';
import Dashboard from './pages/Dashboard';
import ProductionMonitoring from './pages/ProductionMonitoring';
import MachineHealth from './pages/MachineHealth';
import EarlyWarning from './pages/EarlyWarning';
import RiskPrioritisation from './pages/RiskPrioritisation';
import Recommendations from './pages/Recommendations';
import Assistant from './pages/Assistant';
import Reports from './pages/Reports';
import Alerts from './pages/Alerts';
import SettingsPage from './pages/SettingsPage';

function RequireEntry({ children }: { children: React.ReactNode }) {
  const entered = sessionStorage.getItem('fg-entered') === '1';
  return entered ? <>{children}</> : <Navigate to="/entry" replace />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/entry" element={<EntryScreen />} />
        <Route
          path="*"
          element={
            <RequireEntry>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/production" element={<ProductionMonitoring />} />
                  <Route path="/machines" element={<MachineHealth />} />
                  <Route path="/early-warning" element={<EarlyWarning />} />
                  <Route path="/risks" element={<RiskPrioritisation />} />
                  <Route path="/recommendations" element={<Recommendations />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/alerts" element={<Alerts />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Dashboard />} />
                </Routes>
              </AppLayout>
            </RequireEntry>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
