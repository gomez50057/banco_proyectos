import PrivateRoute from '@/routes/PrivateRoute';
import { REGIONAL_ACCESS_GROUPS } from '@/shared/auth/groups';
import RegionalProjectsPanel from '@/views/Regional/projects/RegionalProjectsPanel';

export default function PanelMunicipalPage() {
  return (
    <PrivateRoute allowedGroups={REGIONAL_ACCESS_GROUPS}>
      <RegionalProjectsPanel />
    </PrivateRoute>
  );
}
