import { useState, type FormEvent } from 'react';
import {
  CalendarClock,
  CalendarDays,
  Clock3,
  Eye,
  List,
  Package,
  Pencil,
  TriangleAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useResource, dateLabel } from '../../state/context';
import { DataTable, ErrorBox, ExportButton, Loading, Modal } from '../../components/ui';
import { send } from '../../services/api';

type Product = { id: string; name: string; image: string; sku: string };
type Lot = {
  id: string;
  productId: string;
  code: string;
  quantity: number;
  expiresAt: string | null;
};
type InventoryData = { products: Product[]; lots: Lot[] };
type Expiration = Lot & { product: Product; days: number; expired: boolean };

export default function AdminExpirations() {
  const { user, reload } = useApp();
  const { data, loading, error } = useResource<InventoryData>('/admin/inventory');
  const [status, setStatus] = useState<'all' | 'upcoming' | 'expired'>('all');
  const [detail, setDetail] = useState<Expiration | null>(null);
  const [editing, setEditing] = useState<Expiration | null>(null);
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const products = new Map((data?.products || []).map((product) => [product.id, product]));
  const all: Expiration[] = (data?.lots || [])
    .filter((lot) => lot.quantity > 0 && lot.expiresAt)
    .map((lot) => {
      const expiryUtc = Date.parse(lot.expiresAt + 'T00:00:00Z');
      const days = Math.round((expiryUtc - todayUtc) / 86400000);
      return { ...lot, product: products.get(lot.productId)!, days, expired: days < 0 };
    })
    .filter((lot) => lot.product && lot.days <= 60)
    .sort((a, b) => Math.abs(a.days) - Math.abs(b.days));
  const expiredCount = all.filter((lot) => lot.expired).length;
  const upcomingCount = all.length - expiredCount;
  const rows = all.filter(
    (lot) => status === 'all' || (status === 'expired' ? lot.expired : !lot.expired),
  );
  const exportRows = rows.map((lot) => ({
    producto: lot.product.name,
    lote: lot.code,
    unidades: lot.quantity,
    vencimiento: lot.expiresAt,
    diasRestantes: lot.days,
    estado: lot.expired ? 'Vencido' : 'Próximo a vencer',
  }));
  const openEdit = (lot: Expiration) => {
    setEditing(lot);
    setExpiresAt(lot.expiresAt || '');
    setFormError('');
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setFormError('');
    try {
      await send('/admin/inventory/lots/' + editing.id + '/expiration', { expiresAt }, 'PATCH');
      setEditing(null);
      reload();
      toast.success('Vencimiento actualizado');
    } catch (reason: any) {
      setFormError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const columns = [
    {
      label: 'Producto',
      render: (lot: Expiration) => (
        <div className="expiry-product">
          <img src={lot.product.image} alt="" />
          <strong>{lot.product.name}</strong>
        </div>
      ),
    },
    { label: 'Lote', render: (lot: Expiration) => <strong>{lot.code}</strong> },
    { label: 'Unidades', render: (lot: Expiration) => <strong>{lot.quantity}</strong> },
    {
      label: 'Vencimiento',
      render: (lot: Expiration) => (
        <span className="expiry-date">
          <CalendarDays size={18} />
          {dateLabel(lot.expiresAt!)}
        </span>
      ),
    },
    {
      label: 'Días restantes',
      render: (lot: Expiration) => (
        <span className={'expiry-days ' + (lot.expired ? 'expired' : '')}>{lot.days}</span>
      ),
    },
    {
      label: 'Estado',
      render: (lot: Expiration) => (
        <span className={'expiry-status ' + (lot.expired ? 'expired' : 'upcoming')}>
          <i />
          {lot.expired ? 'Vencido' : 'Próximo'}
        </span>
      ),
    },
    {
      label: 'Acciones',
      render: (lot: Expiration) => (
        <div className="expiry-actions">
          <button
            className="view"
            aria-label={'Ver lote ' + lot.code}
            onClick={() => setDetail(lot)}
          >
            <Eye size={19} />
          </button>
          {user.role === 'ADMIN' && (
            <button
              className="edit"
              aria-label={'Editar vencimiento del lote ' + lot.code}
              onClick={() => openEdit(lot)}
            >
              <Pencil size={17} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="orders-view expirations-view">
      <header className="orders-hero expirations-hero">
        <div className="orders-hero-title expirations-hero-title">
          <span>GESTIÓN DE VENCIMIENTOS</span>
          <h1>Vencimientos</h1>
          <p>Detecta lotes próximos a vencer y evita vender productos vencidos.</p>
        </div>
        <div className="orders-banner expirations-banner">
          <span className="orders-banner-icon expirations-banner-icon">
            <CalendarClock size={50} />
          </span>
          <strong>
            Controla los
            <br />
            <em>vencimientos de tu inventario</em>
          </strong>
        </div>
      </header>
      <div className="orders-stats expirations-stats">
        {[
          ['Lotes por revisar', all.length, Package],
          ['Ya vencidos', expiredCount, TriangleAlert],
          ['Próximos a vencer', upcomingCount, CalendarDays],
        ].map(([label, value, Icon]: any, index) => (
          <article className={'orders-stat expirations-stat expirations-stat-' + index} key={label}>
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
      <div className="expiry-banner expirations-notice">
        <CalendarClock size={35} />
        <div>
          <h3>La fecha pertenece al lote.</h3>
          <p>
            Se muestran lotes con unidades y vencimiento dentro de 60 días, incluidos los vencidos.
            Los vencidos se excluyen del stock vendible.
          </p>
        </div>
      </div>
      <section className="expirations-section">
        <div className="expirations-toolbar">
          <div className="orders-tabs expirations-tabs">
            {[
              ['all', `Todos (${all.length})`, List],
              ['upcoming', `Próximos (${upcomingCount})`, Clock3],
              ['expired', `Vencidos (${expiredCount})`, TriangleAlert],
            ].map(([value, label, Icon]: any) => (
              <button
                key={value}
                className={status === value ? 'active' : ''}
                onClick={() => setStatus(value)}
              >
                <Icon size={20} />
                {label}
              </button>
            ))}
          </div>
          <div className="expirations-toolbar-right">
            <span className="expirations-hint">
              <TriangleAlert size={20} />
              Prioriza el lote con vencimiento más cercano
            </span>
            <ExportButton rows={exportRows} name="vencimientos" />
          </div>
        </div>
        <div className="orders-panel expirations-panel">
          <DataTable
            key={status}
            rows={rows}
            columns={columns}
            pageSize={5}
            numberedPagination
            emptyText="No hay lotes en este estado"
          />
        </div>
      </section>
      {detail && (
        <Modal title={'Lote: ' + detail.code} onClose={() => setDetail(null)}>
          <div className="client-detail-list">
            <div>
              <span>Producto</span>
              <strong>{detail.product.name}</strong>
            </div>
            <div>
              <span>SKU</span>
              <strong>{detail.product.sku}</strong>
            </div>
            <div>
              <span>Unidades</span>
              <strong>{detail.quantity}</strong>
            </div>
            <div>
              <span>Vencimiento</span>
              <strong>{dateLabel(detail.expiresAt!)}</strong>
            </div>
            <div>
              <span>Días restantes</span>
              <strong>{detail.days}</strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{detail.expired ? 'Vencido' : 'Próximo a vencer'}</strong>
            </div>
          </div>
        </Modal>
      )}
      {editing && (
        <Modal
          title={'Editar vencimiento: ' + editing.code}
          onClose={() => !busy && setEditing(null)}
        >
          <form onSubmit={save} className="expiry-form">
            <p>
              Corrige la fecha del lote de <strong>{editing.product.name}</strong>.
            </p>
            <label htmlFor="expiry-date-input">Fecha de vencimiento</label>
            <input
              id="expiry-date-input"
              type="date"
              required
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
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
                onClick={() => setEditing(null)}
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
    </div>
  );
}
