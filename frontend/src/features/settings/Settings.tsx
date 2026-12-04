import { useEffect, useState } from 'react';
import { Save, Store, ShieldCheck, Database, Activity, Mail, MapPin } from 'lucide-react';
import { useResource, useApp } from '../../state/context';
import { Fields } from '../admin/Entities';
import { Loading, ErrorBox, DataTable } from '../../components/ui';
import { send } from '../../services/api';
import { toast } from 'sonner';
import { ControlHeader, ControlStats } from '../control/ControlUI';
export default function Settings() {
  const { data, loading, error } = useResource('/admin/settings');
  const {
    data: audit,
    loading: auditLoading,
    error: auditError,
  } = useResource<any[]>('/admin/audit');
  const { user, reload } = useApp();
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);
  if (user.role !== 'ADMIN') return <ErrorBox message="Requiere administrador" />;
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const dirty =
    data &&
    ['name', 'phone', 'email', 'address', 'currency'].some((key) => form[key] !== data[key]);
  return (
    <div className="control-view settings-view">
      <ControlHeader
        title="Configuración"
        subtitle="Mantén actualizada la información que tus clientes ven en la tienda."
        Icon={Store}
        message="Tu tienda, con cada detalle en su lugar"
        image="/images/admin-welcome-workshop.png"
      />
      <ControlStats
        items={[
          { label: 'Moneda de la tienda', value: 'Soles (PEN)', Icon: Store },
          {
            label: 'Contacto público',
            value: data.email ? 'Configurado' : 'Por completar',
            Icon: Mail,
            tone: 'green',
          },
          {
            label: 'Dirección pública',
            value: data.address ? 'Configurada' : 'Por completar',
            Icon: MapPin,
          },
          {
            label: 'Cambios registrados',
            value: auditLoading ? '…' : auditError ? 'No disponible' : (audit || []).length,
            Icon: Activity,
            tone: 'amber',
          },
        ]}
      />
      <div className="settings-layout">
        <section className="control-panel settings-form">
          <div className="panel-heading">
            <span className="settings-icon">
              <Store size={23} />
            </span>
            <div>
              <h3>Datos de la tienda</h3>
              <p>Se reflejan en la tienda pública</p>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const { id, ...body } = form;
                await send('/admin/settings', body, 'PATCH');
                toast.success('Configuración guardada');
                reload();
              } catch (e: any) {
                toast.error(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Fields
              fields={[
                { key: 'name', label: 'Nombre comercial' },
                { key: 'phone', label: 'Celular (solo dígitos)' },
                { key: 'email', label: 'Correo de contacto', type: 'email' },
                { key: 'address', label: 'Dirección' },
                {
                  key: 'currency',
                  label: 'Moneda',
                  options: [{ value: 'PEN', label: 'Soles peruanos (PEN)' }],
                },
              ]}
              form={form}
              setForm={setForm}
            />
            <div className="form-actions">
              <button
                className="btn secondary"
                type="button"
                disabled={busy || !dirty}
                onClick={() => setForm(data)}
              >
                Descartar cambios
              </button>
              <button className="btn primary" disabled={busy || !dirty}>
                <Save size={17} />
                {busy ? 'Guardando…' : 'Guardar configuración'}
              </button>
            </div>
          </form>
        </section>
        <aside className="settings-notes">
          <div>
            <ShieldCheck size={24} />
            <h3>Acceso por roles</h3>
            <p>
              Los permisos se validan en el servidor. Solo administradores pueden editar el
              catálogo, usuarios y configuración.
            </p>
          </div>
          <div>
            <Database size={24} />
            <h3>Información siempre disponible</h3>
            <p>
              La información guardada se recupera al volver a ingresar. Los datos de contacto se
              muestran en la tienda pública; revisa los cambios antes de guardarlos.
            </p>
          </div>
        </aside>
      </div>
      <section className="control-panel report-table">
        <div className="panel-heading">
          <div>
            <h3>Actividad administrativa</h3>
            <p>Historial de cambios del catálogo y ajustes</p>
          </div>
        </div>
        {auditLoading ? (
          <Loading />
        ) : auditError ? (
          <ErrorBox message={auditError} />
        ) : (
          <DataTable
            rows={[...(audit || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            columns={[
              { label: 'Fecha', render: (r: any) => new Date(r.createdAt).toLocaleString('es-PE') },
              { label: 'Acción', render: (r: any) => r.action },
              { label: 'Módulo', render: (r: any) => r.entity },
              {
                label: 'Usuario',
                render: (r: any) => (
                  <span title={r.userId}>
                    {r.userId === user.id ? user.name : 'Cuenta #' + r.userId.slice(0, 8)}
                  </span>
                ),
              },
              {
                label: 'Registro',
                render: (r: any) => <span className="mono">{r.entityId.slice(0, 12)}</span>,
              },
            ]}
            emptyText="Todavía no hay cambios administrativos registrados"
          />
        )}
      </section>
    </div>
  );
}
