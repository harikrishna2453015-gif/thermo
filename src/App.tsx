import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ThermoLoopProvider } from './context/ThermoLoopContext';
import { AlertsSafety } from './pages/AlertsSafety';
import { CoolingSystem } from './pages/CoolingSystem';
import { EnergyRecovery } from './pages/EnergyRecovery';
import { EquipmentControl } from './pages/EquipmentControl';
import { HistoricalAnalytics } from './pages/HistoricalAnalytics';
import { LiveMonitoring } from './pages/LiveMonitoring';
import { PowerConsumption } from './pages/PowerConsumption';
import { Settings } from './pages/Settings';
import { SystemOverview } from './pages/SystemOverview';
import { WaterRecovery } from './pages/WaterRecovery';

export const DashboardRoutes: React.FC = () => (
  <AppLayout>
    <Routes>
      <Route path="/" element={<SystemOverview />} />
      <Route path="/live-monitoring" element={<LiveMonitoring />} />
      <Route path="/cooling-system" element={<CoolingSystem />} />
      <Route path="/water-recovery" element={<WaterRecovery />} />
      <Route path="/energy-recovery" element={<EnergyRecovery />} />
      <Route path="/power-consumption" element={<PowerConsumption />} />
      <Route path="/equipment-control" element={<EquipmentControl />} />
      <Route path="/historical-analytics" element={<HistoricalAnalytics />} />
      <Route path="/alerts-safety" element={<AlertsSafety />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </AppLayout>
);

export const App: React.FC = () => {
  return (
    <ThermoLoopProvider>
      <BrowserRouter>
        <DashboardRoutes />
      </BrowserRouter>
    </ThermoLoopProvider>
  );
};

export default App;
