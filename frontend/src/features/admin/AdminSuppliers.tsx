import { useState } from 'react';
import {
  Trash2,
  CalendarDays,
  Check,
  Eye,
  Pencil,
  Plus,
  ShoppingCart,
  Truck,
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

type Supplier = {
  id: string;
  name: string;
  ruc: string;
  contact: string;
  phone: string;
  email: string;
  active: boolean;
};
type Purchase = {
  id: string;
  supplierId: string | null;
  status: string;
  total: number;
  createdAt: string;
};
const emptySupplier = { name: '', ruc: '', contact: '', phone: '', email: '', active: true };
const supplierFields = [
  { key: 'name', label: 'Nombre o razón social' },
  { key: 'ruc', label: 'RUC (11 dígitos)' },
  { key: 'contact', label: 'Persona de contacto' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'email', label: 'Correo electrónico', type: 'email' },
  { key: 'active', label: 'Proveedor activo', type: 'checkbox' },
];

export default function AdminSuppliers() {
  const { user, reload } = useApp();
  const { data: suppliers, loading, error } = useResource<Supplier[]>('/admin/suppliers');
  const {
    data: purchasesData,
    loading: purchasesLoading,
    error: purchasesError,
  } = useResource<{ records: Purchase[] }>('/admin/purchases');
  const [term, setTerm] = useState('');
  const [state, setState] = useState('all');
  const [editing, setEditing] = useState<Supplier | null | undefined>(undefined);
  const [form, setForm] = useState<any>(emptySupplier);
  const [detail, setDetail] = useState<Supplier | null>(null);
  const [confirm, setConfirm] = useState<Supplier | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading || purchasesLoading) return <Loading />;
  if (error || purchasesError) return <ErrorBox message={error || purchasesError} />;

  const all = suppliers || [];
  const purchases = (purchasesData?.records || []).filter(
    (purchase) => purchase.status !== 'ANULADA',
  );
  const activeCount = all.filter((supplier) => supplier.active).length;
  const inactiveCount = all.length - activeCount;
  const purchaseTotal = purchases
    .filter(
      (purchase) =>
        purchase.supplierId && all.some((supplier) => supplier.id === purchase.supplierId),
    )
    .reduce((sum, purchase) => sum + purchase.total, 0);
  const supplierPurchases = (id: string) =>
    purchases.filter((purchase) => purchase.supplierId === id);
  const lastPurchase = (id: string) =>
    supplierPurchases(id).reduce<string | null>(
      (latest, purchase) => (!latest || purchase.createdAt > latest ? purchase.createdAt : latest),
      null,
    );
  const rows = all.filter(
    (supplier) =>
      [supplier.name, supplier.ruc, supplier.contact, supplier.phone, supplier.email]
        .join(' ')
        .toLocaleLowerCase('es-PE')
        .includes(term.toLocaleLowerCase('es-PE')) &&
      (state === 'all' || (state === 'active' ? supplier.active : !supplier.active)),
  );
  const open = (supplier: Supplier | null = null) => {
    setEditing(supplier);
    setForm(supplier ? { ...supplier } : { ...emptySupplier });
    setFormError('');
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const body = {
        name: form.name,
        ruc: form.ruc,
        contact: form.contact,
        phone: form.phone,
        email: form.email,
        active: Boolean(form.active),
      };
      await send(
        '/admin/suppliers' + (editing ? '/' + editing.id : ''),
        body,
        editing ? 'PATCH' : 'POST',
      );
      setEditing(undefined);
      reload();
      toast.success(editing ? 'Proveedor actualizado' : 'Proveedor registrado');
    } catch (reason: any) {
      setFormError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const columns = [
    {
      label: 'Nombre',
      render: (supplier: Supplier) => (
        <div className="client-name">
          <span>{supplier.name.trim().slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{supplier.name}</strong>
            <small>{supplier.email}</small>
          </div>
        </div>
      ),
    },
    {
      label: 'RUC',
      render: (supplier: Supplier) => <span className="client-document">{supplier.ruc}</span>,
    },
    { label: 'Teléfono', render: (supplier: Supplier) => <span>{supplier.phone}</span> },
    {
      label: 'Email',
      render: (supplier: Supplier) => <span className="client-email">{supplier.email}</span>,
    },
    {
      label: 'Estado',
      render: (supplier: Supplier) => (
        <span className={'client-status ' + (supplier.active ? 'active' : 'inactive')}>
          <i />
          {supplier.active ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      label: 'Última compra',
      render: (supplier: Supplier) => (
        <span className="client-date">
          <CalendarDays size={17} />
          {lastPurchase(supplier.id) ? dateLabel(lastPurchase(supplier.id)!) : '—'}
        </span>
      ),
    },
    {
      label: 'Acciones',
      render: (supplier: Supplier) => (
        <div className="client-actions">
          <button
            className="view"
            aria-label={'Ver proveedor ' + supplier.name}
            onClick={() => setDetail(supplier)}
          >
            <Eye size={18} />
          </button>
          {user.role === 'ADMIN' && (
            <button
              className="edit"
              aria-label={'Editar proveedor ' + supplier.name}
              onClick={() => open(supplier)}
            >
              <Pencil size={17} />
            </button>
          )}
          {user.role === 'ADMIN' && supplier.active && (
            <button
              className="deactivate"
              aria-label={'Desactivar proveedor ' + supplier.name}
              onClick={() => setConfirm(supplier)}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="orders-view clients-view suppliers-view">
      <header className="orders-hero clients-hero suppliers-hero">
        <div className="orders-hero-title clients-hero-title suppliers-hero-title">
          <span>GESTIÓN DE PROVEEDORES</span>
          <h1>Proveedores</h1>
          <p>Tus aliados para mantener el negocio abastecido.</p>
        </div>
        <div className="orders-banner clients-banner suppliers-banner">
          <span className="orders-banner-icon clients-banner-icon suppliers-banner-icon">
            <Truck size={45} />
          </span>
          <strong>
            Gestiona y organiza
            <br />
            <em>a tus proveedores</em>
          </strong>
        </div>
      </header>
      <div className="orders-stats clients-stats suppliers-stats">
        {[
          ['Total de proveedores', all.length, Users],
          ['Compras totales', money(purchaseTotal), ShoppingCart],
          ['Proveedores activos', activeCount, Check],
          ['Proveedores inactivos', inactiveCount, X],
        ].map(([label, value, Icon]: any, index) => (
          <article
            className={'orders-stat clients-stat suppliers-stat suppliers-stat-' + index}
            key={label}
          >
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
      <section className="orders-panel clients-panel suppliers-panel">
        <div className="orders-panel-top clients-panel-top suppliers-panel-top">
          <div className="orders-tabs clients-tabs suppliers-tabs">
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
          <div className="orders-panel-actions clients-panel-actions suppliers-panel-actions">
            <ExportButton rows={rows} name="proveedores" />
            {user.role === 'ADMIN' && (
              <button className="btn primary" onClick={() => open()}>
                <Plus size={21} />
                Añadir proveedor
              </button>
            )}
          </div>
        </div>
        <div className="orders-filters clients-filters suppliers-filters">
          <SearchInput
            value={term}
            onChange={setTerm}
            placeholder="Buscar proveedores por nombre, RUC o teléfono…"
          />
        </div>
        <DataTable
          key={[state, term].join('|')}
          rows={rows}
          columns={columns}
          pageSize={5}
          numberedPagination
          emptyText="Los proveedores registrados aparecerán aquí"
        />
      </section>
      {detail && (
        <Modal title={'Proveedor: ' + detail.name} onClose={() => setDetail(null)}>
          <div className="client-detail-list">
            <div>
              <span>RUC</span>
              <strong>{detail.ruc}</strong>
            </div>
            <div>
              <span>Contacto</span>
              <strong>{detail.contact || '—'}</strong>
            </div>
            <div>
              <span>Teléfono</span>
              <strong>{detail.phone}</strong>
            </div>
            <div>
              <span>Correo</span>
              <strong>{detail.email}</strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{detail.active ? 'Activo' : 'Inactivo'}</strong>
            </div>
            <div>
              <span>Compras registradas</span>
              <strong>{supplierPurchases(detail.id).length}</strong>
            </div>
            <div>
              <span>Importe total</span>
              <strong>
                {money(
                  supplierPurchases(detail.id).reduce((sum, purchase) => sum + purchase.total, 0),
                )}
              </strong>
            </div>
            <div>
              <span>Última compra</span>
              <strong>
                {lastPurchase(detail.id) ? dateLabel(lastPurchase(detail.id)!) : 'Sin compras'}
              </strong>
            </div>
          </div>
        </Modal>
      )}
      {editing !== undefined && (
        <Modal
          title={(editing ? 'Editar' : 'Añadir') + ' proveedor'}
          onClose={() => !busy && setEditing(undefined)}
        >
          <form onSubmit={save}>
            <Fields
              fields={supplierFields}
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
        <Modal title="Desactivar proveedor" onClose={() => !busy && setConfirm(null)}>
          <p className="confirm-copy">
            Se desactivará <strong>{confirm.name}</strong>. El historial de compras se conservará.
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
                  await api('/admin/suppliers/' + confirm.id, { method: 'DELETE' });
                  setConfirm(null);
                  reload();
                  toast.success('Proveedor desactivado');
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
