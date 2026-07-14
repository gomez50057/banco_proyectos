'use client';

import dynamic from 'next/dynamic';
import PrivateRoute from '@/routes/PrivateRoute';

const DashboardInvestment = dynamic(
  () => import('@/views/visualizer/dashboard/DashboardInvestment'),
  { ssr: false }
);

export default function PanelAdminPage() {
  return (
    <PrivateRoute allowedGroups={['responsable']}>
      <DashboardInvestment />
    </PrivateRoute>
  );
}
