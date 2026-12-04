import AdminUsers from '../../features/control/AdminUsers';
import { AdminPage } from '../../components/PageShells';
export default function Page() {
  return (
    <AdminPage adminOnly>
      <AdminUsers />
    </AdminPage>
  );
}
