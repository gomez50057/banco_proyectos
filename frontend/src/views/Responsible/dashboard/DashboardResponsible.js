'use client';

import CRUDTable from '../projectRegistration/CRUDTable';
import RoleDashboard from '@/shared/components/RoleDashboard';

const DashboardResponsible = () => (
  <RoleDashboard
    storageKey="responsibleActiveComponent"
    menuItems={[
      { id: 'CRUDTable', icon: 'formulario', label: 'Registro de Proyectos Admin', content: <CRUDTable /> },
    ]}
  />
);

export default DashboardResponsible;
