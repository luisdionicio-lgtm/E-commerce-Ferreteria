import { useEffect, useState } from 'react';
import {
  Archive,
  RefreshCw,
  CalendarDays,
  Check,
  Eye,
  Pencil,
  Plus,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useApp, useResource, money, dateLabel } from '../../state/context';
import {
  DataTable,
  ErrorBox,
  ExportButton,
  Loading,
  Modal,
  SearchInput,
} from '../../components/ui';
import { api, send } from '../../services/api';
import { toast } from 'sonner';
import { Fields } from './Entities';

type Customer = {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  active: boolean;
  userId?: string | null;
  address?: string;
  orders?: { id: string; createdAt: string; status: string; total: number }[];
};
type Sale = {
  id: string;
  customerId: string | null;
  status: string;
  total: number;
  createdAt: string;
};
const emptyCustomer = { name: '', document: '', phone: '', address: '', email: '', active: true };
const customerFields = [
  { key: 'name', label: 'Nombre o razón social' },
  { key: 'document', label: 'DNI o RUC (opcional)', required: false },
  { key: 'phone', label: 'Teléfono (opcional)', required: false },
  { key: 'address', label: 'Dirección (opcional)', type: 'textarea', required: false },
  { key: 'email', label: 'Correo electrónico', type: 'email' },
  { key: 'active', label: 'Cliente activo', type: 'checkbox' },
];

export default function AdminCustomers() {
  const { user, reload } = useApp();
  const { data: customers, loading, error } = useResource<Customer[]>('/admin/customers');
  const {
    data: salesData,
    loading: salesLoading,
    error: salesError,
  } = useResource<{ records: Sale[] }>('/admin/sales');
  const [term, setTerm] = useState('');
  const [state, setState] = useState('all');
  const [editing, setEditing] = useState<Customer | null | undefined>(undefined);
  const [form, setForm] = useState<any>(emptyCustomer);
  const [detail, setDetail] = useState<Customer | null>(null);
  const [confirm, setConfirm] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    if (editing !== undefined || detail || confirm || busy) return;
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload, editing, detail, confirm, busy]);
  if (loading || salesLoading) return <Loading />;
  if (error || salesError) return <ErrorBox message={error || salesError} />;

  const all = customers || [];
  const sales = (salesData?.records || []).filter((sale) => sale.status === 'CONFIRMADA');
  const activeCount = all.filter((customer) => customer.active).length;
  const inactiveCount = all.length - activeCount;
  const purchaseTotal = sales
    .filter((sale) => sale.customerId && all.some((customer) => customer.id === sale.customerId))
    .reduce((sum, sale) => sum + sale.total, 0);
  const customerSales = (id: string) => sales.filter((sale) => sale.customerId === id);
  const lastPurchase = (id: string) =>
    customerSales(id).reduce<string | null>(
      (latest, sale) => (!latest || sale.createdAt > latest ? sale.createdAt : latest),
      null,
    );
  const rows = all.filter(
    (customer) =>
      [customer.name, customer.document, customer.phone, customer.email]
        .join(' ')
        .toLocaleLowerCase('es-PE')
        .includes(term.toLocaleLowerCase('es-PE')) &&
      (state === 'all' || (state === 'active' ? customer.active : !customer.active)),
  );
  const open = (customer: Customer | null = null) => {
    setEditing(customer);
    setForm(customer ? { ...customer } : { ...emptyCustomer });
    setFormError('');
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const body = {
        name: form.name,
        document: form.document,
        phone: form.phone,
        address: form.address || '',
        email: form.email,
        active: Boolean(form.active),
      };
      await send(
        '/admin/customers' + (editing ? '/' + editing.id : ''),
        body,
        editing ? 'PATCH' : 'POST',
      );
      setEditing(undefined);
      reload();
      toast.success(editing ? 'Cliente actualizado' : 'Cliente registrado');
    } catch (reason: any) {
      setFormError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const columns = [
    {
      label: 'Nombre',
      render: (customer: Customer) => (
        <div className="client-name">
          <span>{customer.name.trim().slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{customer.name}</strong>
            <small>
              {customer.email}
              {customer.userId ? ' · Cuenta web' : ''}
            </small>
          </div>
        </div>
      ),
    },
    {
      label: 'DNI / RUC',
      render: (customer: Customer) => (
        <span className="client-document">{customer.document || 'Sin registrar'}</span>
      ),
    },
    {
      label: 'Teléfono',
      render: (customer: Customer) => <span>{customer.phone || 'Sin registrar'}</span>,
    },
    {
      label: 'Email',
      render: (customer: Customer) => <span className="client-email">{customer.email}</span>,
    },
    {
      label: 'Estado',
      render: (customer: Customer) => (
        <span className={'client-status ' + (customer.active ? 'active' : 'inactive')}>
          <i />
          {customer.active ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      label: 'Pedidos web',
      render: (customer: Customer) => <strong>{customer.orders?.length || 0}</strong>,
    },
    {
      label: 'Última compra',
      render: (customer: Customer) => (
        <span className="client-date">
          <CalendarDays size={17} />
          {lastPurchase(customer.id) ? dateLabel(lastPurchase(customer.id)!) : '—'}
        </span>
      ),
    },
    {
      label: 'Acciones',
      render: (customer: Customer) => (
        <div className="client-actions">
          <button
            className="view"
            aria-label={'Ver cliente ' + customer.name}
            onClick={() => setDetail(customer)}
          >
            <Eye size={18} />
          </button>
          {user.role === 'ADMIN' && (
            <button
              className="edit"
              aria-label={'Editar cliente ' + customer.name}
              onClick={() => open(customer)}
            >
              <Pencil size={17} />
            </button>
          )}
          {user.role === 'ADMIN' && customer.active && (
            <button
              className="deactivate"
              aria-label={'Desactivar cliente ' + customer.name}
              onClick={() => setConfirm(customer)}
            >
              <Archive size={17} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="orders-view clients-view">
      <header className="orders-hero clients-hero">
        <div className="orders-hero-title clients-hero-title">
          <span>GESTIÓN DE CLIENTES</span>
          <h1>Clientes</h1>
          <p>Conoce a quienes construyen contigo.</p>
        </div>
        <div className="orders-banner clients-banner">
          <span className="orders-banner-icon clients-banner-icon">
            <Users size={45} />
          </span>
          <strong>
            Administra y conoce
            <br />
            <em>a tus clientes</em>
          </strong>
        </div>
      </header>
      <div className="orders-stats clients-stats">
        {[
          ['Total de clientes', all.length, Users],
          ['Clientes activos', activeCount, Check],
          ['Clientes inactivos', inactiveCount, X],
          ['Compras totales', money(purchaseTotal), ShoppingCart],
        ].map(([label, value, Icon]: any, index) => (
          <article className={'orders-stat clients-stat clients-stat-' + index} key={label}>
            <span className="orders-stat-icon">
              <Icon size={29} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>
      <section className="orders-panel clients-panel">
        <div className="orders-panel-top clients-panel-top">
          <div className="orders-tabs clients-tabs">
            {[
              ['all', `Todos (${all.length})`, Users],
              ['active', `Activos (${activeCount})`, Check],
              ['inactive', `Inactivos (${inactiveCount})`, X],
            ].map(([value, label, Icon]: any) => (
              <button
                key={value}
                className={state === value ? 'active' : ''}
                onClick={() => setState(value)}
              >
                <Icon size={19} />
                {label}
              </button>
            ))}
          </div>
          <div className="orders-panel-actions clients-panel-actions">
            <button className="btn secondary" onClick={reload} aria-label="Actualizar clientes">
              <RefreshCw size={17} />
              Actualizar
            </button>
            <ExportButton
              rows={rows.map((c) => ({
                nombre: c.name,
                documento: c.document,
                telefono: c.phone,
                direccion: c.address || '',
                correo: c.email,
                activo: c.active,
                pedidos_web: c.orders?.length || 0,
              }))}
              name="clientes"
            />
            {user.role === 'ADMIN' && (
              <button className="btn primary" onClick={() => open()}>
                <Plus size={21} />
                Añadir cliente
              </button>
            )}
          </div>
        </div>
        <div className="orders-filters clients-filters">
          <SearchInput
            value={term}
            onChange={setTerm}
            placeholder="Buscar clientes por nombre, DNI / RUC, correo o teléfono…"
          />
        </div>
        <DataTable
          key={[state, term].join('|')}
          rows={rows}
          columns={columns}
          pageSize={5}
          numberedPagination
          emptyText="Los clientes registrados aparecerán aquí"
        />
      </section>
      {detail && (
        <Modal title={'Cliente: ' + detail.name} onClose={() => setDetail(null)}>
          <div className="client-detail-list">
            <div>
              <span>DNI / RUC</span>
              <strong>{detail.document || 'Sin registrar'}</strong>
            </div>
            <div>
              <span>Teléfono</span>
              <strong>{detail.phone || 'Sin registrar'}</strong>
            </div>
            <div>
              <span>Correo</span>
              <strong>{detail.email}</strong>
            </div>
            <div>
              <span>Dirección</span>
              <strong>{detail.address || 'Sin registrar'}</strong>
            </div>
            <div>
              <span>Origen</span>
              <strong>{detail.userId ? 'Cuenta web vinculada' : 'Contacto comercial'}</strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{detail.active ? 'Activo' : 'Inactivo'}</strong>
            </div>
            <div>
              <span>Compras confirmadas</span>
              <strong>{customerSales(detail.id).length}</strong>
            </div>
            <div>
              <span>Importe total</span>
              <strong>
                {money(customerSales(detail.id).reduce((sum, sale) => sum + sale.total, 0))}
              </strong>
            </div>
            <div>
              <span>Última compra</span>
              <strong>
                {lastPurchase(detail.id) ? dateLabel(lastPurchase(detail.id)!) : 'Sin compras'}
              </strong>
            </div>
          </div>
          <h3>Pedidos web de esta cuenta</h3>
          <DataTable
            rows={detail.orders || []}
            emptyText="Este cliente aún no tiene pedidos web"
            columns={[
              { label: 'Código', render: (r) => '#' + r.id.slice(0, 8).toUpperCase() },
              { label: 'Fecha', render: (r) => dateLabel(r.createdAt) },
              { label: 'Estado', render: (r) => r.status.replaceAll('_', ' ') },
              { label: 'Total', render: (r) => money(r.total) },
            ]}
          />
        </Modal>
      )}
      {editing !== undefined && (
        <Modal
          title={(editing ? 'Editar' : 'Añadir') + ' cliente'}
          onClose={() => !busy && setEditing(undefined)}
        >
          <form onSubmit={save}>
            <Fields
              fields={customerFields}
              form={form}
              setForm={setForm}
              editing={Boolean(editing)}
            />
            {formError && (
              <p className="field-error" role="alert">
                {formError}
              </p>
            )}
            <div className="form-actions">
              <button
                className="btn secondary"
                type="button"
                disabled={busy}
                onClick={() => setEditing(undefined)}
              >
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {confirm && (
        <Modal title="Desactivar cliente" onClose={() => !busy && setConfirm(null)}>
          <p className="confirm-copy">
            Se desactivará <strong>{confirm.name}</strong>. El historial de ventas se conservará.
          </p>
          <div className="form-actions">
            <button className="btn secondary" disabled={busy} onClick={() => setConfirm(null)}>
              Volver
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api('/admin/customers/' + confirm.id, { method: 'DELETE' });
                  setConfirm(null);
                  reload();
                  toast.success('Cliente desactivado');
                } catch (reason: any) {
                  toast.error(reason.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Confirmar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
