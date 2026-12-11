import { isAdminAuthenticated } from '@/lib/auth';
import {
  getPublicOverview,
  getSettings,
  listAllIhsansWithStats,
} from '@/lib/db';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { AdminLogin } from '@/components/admin/AdminLogin';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLogin />;
  }

  const ihsans = await listAllIhsansWithStats();
  const settings = await getSettings();
  const overview = await getPublicOverview();

  return (
    <AdminDashboard
      initialIhsans={ihsans}
      initialSettings={settings}
      initialCompletedTotal={overview.totalCompletedIhsans}
    />
  );
}
