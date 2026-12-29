import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { ContractsPage } from '@/pages/ContractsPage';
import { ContractDetailPage } from '@/pages/ContractDetailPage';
import { CounterpartiesPage } from '@/pages/CounterpartiesPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { ObligationsPage } from '@/pages/ObligationsPage';
import { ReviewsPage } from '@/pages/ReviewsPage';
import { RenewalsPage } from '@/pages/RenewalsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/contracts" element={<ContractsPage />} />
          <Route path="/contracts/:id" element={<ContractDetailPage />} />
          <Route path="/counterparties" element={<CounterpartiesPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/obligations" element={<ObligationsPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/renewals" element={<RenewalsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
