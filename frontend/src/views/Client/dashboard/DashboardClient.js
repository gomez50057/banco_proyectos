'use client';

import ClientProjects from '../projectRegistration/ClientProjects';
import RoleDashboard from '@/shared/components/RoleDashboard';

const DashboardClient = () => (
  <RoleDashboard
    storageKey="clientActiveComponent"
    menuItems={[
      { id: 'formulario', icon: 'formulario', label: 'Registro de Proyectos', content: <ClientProjects /> },
    ]}
  />
);

export default DashboardClient;
