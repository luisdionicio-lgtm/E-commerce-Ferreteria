import { useState } from 'react';
import {
  Plus,
  Trash2,
  Check,
  Eye,
  ShoppingBag,
  Truck,
  CalendarDays,
  List,
  Clock3,
  Box,
  Users,
  Pencil,
  CircleX,
  Printer,
  Store,
  Coins,
  CreditCard,
} from 'lucide-react';
import { Link } from '../../state/navigation';
import {
  fulfillmentLabels,
  paymentLabels,
  type FulfillmentStatus,
  type Payment,
} from '../orders/types';
import { useApp, useResource, money, dateLabel } from '../../state/context';
import {
  DataTable,
  Modal,
  Loading,
  ErrorBox,
  SearchInput,
  ExportButton,
  Status,
} from '../../components/ui';
import { send } from '../../services/api';
import { toast } from 'sonner';
type Line = { productId: string; quantity: number; cost: string; expiresAt: string };
export default function Operations({ module }: { module: 'compras' | 'ventas' | 'pedidos' }) {
  const kind = module === 'compras' ? 'purchases' : module === 'ventas' ? 'sales' : 'orders';
  const { data: d, loading, error } = useResource('/admin/' + kind);
  const { data: products } = useResource<any[]>('/admin/products');
  const { data: suppliers } = useResource<any[]>('/admin/suppliers');
  const { data: customers } = useResource<any[]>('/admin/customers');
  const { user, reload } = useApp();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [open, setOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [action, setAction] = useState<{ record: any; type: string } | null>(null);
  const [lines, setLines] = useState<Line[]>([
    { productId: '', quantity: 1, cost: '', expiresAt: '' },
  ]);
  const [party, setParty] = useState('');
  const [payment, setPayment] = useState('EFECTIVO');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [orderCustomer, setOrderCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const product = (id: string) => products?.find((p) => p.id === id);
  const orderPayment = (id: string): Payment | undefined =>
    d.payments?.find((payment: Payment & { orderId: string }) => payment.orderId === id);
  const nextDelivery = (record: { fulfillmentStatus?: string }): FulfillmentStatus =>
    (({ POR_PREPARAR: 'EN_PREPARACION', EN_PREPARACION: 'LISTO', LISTO: 'ENTREGADO' })[
      record.fulfillmentStatus || 'POR_PREPARAR'
    ] as FulfillmentStatus) || 'ENTREGADO';
  const rows = d.records.filter((r: any) => {
    const relatedItems = d.items.filter(
      (item: any) =>
        item[module === 'compras' ? 'purchaseId' : module === 'ventas' ? 'saleId' : 'orderId'] ===
        r.id,
    );
    const searchText = [
      JSON.stringify(r),
      module === 'compras' ? suppliers?.find((supplier) => supplier.id === r.supplierId)?.name : '',
      module === 'ventas'
        ? customers?.find((customer) => customer.id === r.customerId)?.name || 'Venta al público'
        : '',
      ...relatedItems.map((item: any) => product(item.productId)?.name || ''),
    ]
      .join(' ')
      .toLocaleLowerCase('es-PE');
    const age = (Date.now() - new Date(r.createdAt).getTime()) / 86400000;
    return (
      searchText.includes(term.toLocaleLowerCase('es-PE')) &&
      (status === 'all' || r.status === status) &&
      (dateRange === 'all' || age <= Number(dateRange))
    );
  });
  const total = lines.reduce(
    (n, l) =>
      n +
      (module === 'compras' ? Math.round(Number(l.cost) * 100) : product(l.productId)?.price || 0) *
        l.quantity,
    0,
  );
  const change = (i: number, key: keyof Line, value: any) =>
    setLines((old) => old.map((l, j) => (j === i ? { ...l, [key]: value } : l)));
  const createOrderRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      await send('/admin/orders', {
        customerName: orderCustomer.name.trim(),
        phone: orderCustomer.phone.trim(),
        email: orderCustomer.email.trim(),
        address: orderCustomer.address.trim(),
        items: lines.map((line) => ({
          productId: line.productId,
          quantity: Number(line.quantity),
        })),
      });
      setOpen(false);
      reload();
      toast.success('Pedido web registrado');
    } catch (error: any) {
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const items = lines.map((l) => ({
        productId: l.productId,
        quantity: Number(l.quantity),
        ...(module === 'compras'
          ? { cost: Math.round(Number(l.cost) * 100), expiresAt: l.expiresAt || null }
          : {}),
      }));
      await send(
        '/admin/' + kind + (editingRecord ? '/' + editingRecord.id : ''),
        module === 'compras'
          ? { supplierId: party, items }
          : { customerId: party || undefined, items, payment },
        editingRecord ? 'PATCH' : 'POST',
      );
      setOpen(false);
      setEditingRecord(null);
      reload();
      toast.success(
        module === 'compras'
          ? editingRecord
            ? 'Compra pendiente actualizada'
            : 'Compra registrada. Confirma recepción para ingresar stock.'
          : 'Venta confirmada y stock actualizado',
      );
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const openPurchase = (record: any = null) => {
    setEditingRecord(record);
    setParty(record?.supplierId || '');
    setLines(
      record
        ? d.items
            .filter((item: any) => item.purchaseId === record.id)
            .map((item: any) => ({
              productId: item.productId,
              quantity: item.quantity,
              cost: String(item.cost / 100),
              expiresAt: item.expiresAt || '',
            }))
        : [{ productId: '', quantity: 1, cost: '', expiresAt: '' }],
    );
    setFormError('');
    setOpen(true);
  };
  const perform = async () => {
    if (!action) return;
    setBusy(true);
    try {
      if (action.type === 'confirm')
        await send('/admin/sales', { orderId: action.record.id, items: [], payment: 'EFECTIVO' });
      else if (action.type === 'fulfillment')
        await send(
          `/admin/orders/${action.record.id}/fulfillment`,
          { status: nextDelivery(action.record) },
          'PATCH',
        );
      else await send('/admin/' + kind + '/' + action.record.id + '/' + action.type, {});
      setAction(null);
      reload();
      toast.success('Operación completada');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const purchaseColumns = [
    {
      label: 'Operación',
      render: (r: any) => (
        <div className="purchase-operation">
          <strong>#{r.id.slice(0, 8).toUpperCase()}</strong>
          <small>{dateLabel(r.createdAt)}</small>
        </div>
      ),
    },
    {
      label: 'Proveedor',
      render: (r: any) => (
        <div className="purchase-supplier">
          <span>
            <Truck size={21} />
          </span>
          <strong>
            {suppliers?.find((supplier) => supplier.id === r.supplierId)?.name || 'Proveedor'}
          </strong>
        </div>
      ),
    },
    {
      label: 'Productos',
      render: (r: any) => (
        <strong>
          {d.items
            .filter((item: any) => item.purchaseId === r.id)
            .reduce((sum: number, item: any) => sum + item.quantity, 0)}
        </strong>
      ),
    },
    { label: 'Total', render: (r: any) => <strong>{money(r.total)}</strong> },
    {
      label: 'Fecha',
      render: (r: any) => (
        <span className="purchase-date">
          <CalendarDays size={17} />
          {dateLabel(r.createdAt)}
        </span>
      ),
    },
    { label: 'Estado', render: (r: any) => <Status value={r.status} /> },
    {
      label: 'Acciones',
      render: (r: any) => (
        <div className="purchase-actions">
          {r.status === 'PENDIENTE' && (
            <button className="receive" onClick={() => setAction({ record: r, type: 'receive' })}>
              <Check size={18} />
              Confirmar recepción
            </button>
          )}
          <button
            className="view"
            aria-label={'Ver compra ' + r.id.slice(0, 8)}
            onClick={() => setDetail(r)}
          >
            <Eye size={18} />
          </button>
          {r.status === 'PENDIENTE' && (
            <button
              className="edit"
              aria-label={'Editar compra ' + r.id.slice(0, 8)}
              onClick={() => openPurchase(r)}
            >
              <Pencil size={17} />
            </button>
          )}
          {r.status === 'PENDIENTE' && (
            <button
              className="cancel"
              aria-label={'Anular compra ' + r.id.slice(0, 8)}
              onClick={() => setAction({ record: r, type: 'cancel' })}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      ),
    },
  ];
  const confirmedSales =
    module === 'ventas' ? d.records.filter((record: any) => record.status === 'CONFIRMADA') : [];
  const confirmedRevenue = confirmedSales.reduce(
    (sum: number, record: any) => sum + record.total,
    0,
  );
  const salesColumns = [
    {
      label: 'Operación',
      render: (r: any) => (
        <div className="sale-operation">
          <strong>#{r.id.slice(0, 8).toUpperCase()}</strong>
          <small>{dateLabel(r.createdAt)}</small>
        </div>
      ),
    },
    {
      label: 'Cliente',
      render: (r: any) => (
        <div className="sale-customer">
          <span>
            <Users size={21} />
          </span>
          <strong>
            {customers?.find((customer) => customer.id === r.customerId)?.name ||
              'Cliente mostrador'}
          </strong>
        </div>
      ),
    },
    {
      label: 'Productos',
      render: (r: any) => (
        <strong>
          {d.items
            .filter((item: any) => item.saleId === r.id)
            .reduce((sum: number, item: any) => sum + item.quantity, 0)}
        </strong>
      ),
    },
    {
      label: 'Total',
      render: (r: any) => <strong className="sale-total">{money(r.total)}</strong>,
    },
    {
      label: 'Fecha',
      render: (r: any) => (
        <span className="sale-date">
          <CalendarDays size={18} />
          {dateLabel(r.createdAt)}
        </span>
      ),
    },
    { label: 'Estado', render: (r: any) => <Status value={r.status} /> },
    {
      label: 'Acciones',
      render: (r: any) => (
        <div className="sale-actions">
          <button
            className="view"
            aria-label={'Ver venta ' + r.id.slice(0, 8)}
            onClick={() => setDetail(r)}
          >
            <Eye size={18} />
          </button>
          <button
            className="print"
            aria-label={'Imprimir venta ' + r.id.slice(0, 8)}
            onClick={() => {
              setDetail(r);
              setTimeout(() => window.print(), 150);
            }}
          >
            <Printer size={18} />
          </button>
          {r.status === 'CONFIRMADA' && user.role === 'ADMIN' && (
            <button
              className="cancel"
              aria-label={'Anular venta ' + r.id.slice(0, 8)}
              onClick={() => setAction({ record: r, type: 'cancel' })}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      ),
    },
  ];
  const orderCounts = {
    pending: d.records.filter((record: any) => record.status === 'PENDIENTE').length,
    confirmed: d.records.filter((record: any) => record.status === 'CONFIRMADO').length,
    cancelled: d.records.filter((record: any) => record.status === 'ANULADO').length,
  };
  const orderColumns = [
    {
      label: 'Pedido',
      render: (r: any) => (
        <div className="order-operation">
          <strong>#{r.id.slice(0, 8).toUpperCase()}</strong>
          <small>{dateLabel(r.createdAt)}</small>
        </div>
      ),
    },
    {
      label: 'Cliente',
      render: (r: any) => (
        <div className="order-customer">
          <span>
            {r.customerName
              ?.trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part: string) => part[0])
              .join('')
              .toUpperCase() || 'CL'}
          </span>
          <strong>{r.customerName}</strong>
        </div>
      ),
    },
    {
      label: 'Productos',
      render: (r: any) => (
        <strong>
          {d.items
            .filter((item: any) => item.orderId === r.id)
            .reduce((sum: number, item: any) => sum + item.quantity, 0)}
        </strong>
      ),
    },
    {
      label: 'Total',
      render: (r: any) => <strong className="order-total">{money(r.total)}</strong>,
    },
    { label: 'Estado', render: (r: any) => <Status value={r.status} /> },
    {
      label: 'Pago / entrega',
      render: (r: any) =>
        r.status === 'CONFIRMADO' ? (
          <span className="order-progress">
            <Truck size={17} />
            {fulfillmentLabels[(r.fulfillmentStatus || 'POR_PREPARAR') as FulfillmentStatus]}
          </span>
        ) : r.status === 'PENDIENTE' ? (
          <span className="order-payment">
            <CreditCard size={17} />
            {orderPayment(r.id) ? paymentLabels[orderPayment(r.id)!.status] : 'Pago por confirmar'}
          </span>
        ) : (
          <span className="order-muted">Pedido cancelado</span>
        ),
    },
    {
      label: 'Acciones',
      render: (r: any) => (
        <div className="order-actions">
          <button
            className="view"
            aria-label={'Ver pedido ' + r.id.slice(0, 8)}
            onClick={() => setDetail(r)}
          >
            <Eye size={18} />
          </button>
          {r.status === 'PENDIENTE' &&
            (orderPayment(r.id) && orderPayment(r.id)?.status !== 'CANCELADO' ? (
              <Link
                className="review"
                to="/admin/pagos"
                aria-label={'Revisar pago del pedido ' + r.id.slice(0, 8)}
              >
                <CreditCard size={18} />
              </Link>
            ) : (
              <button
                className="confirm"
                aria-label={'Confirmar pedido ' + r.id.slice(0, 8)}
                onClick={() => setAction({ record: r, type: 'confirm' })}
              >
                <Check size={18} />
              </button>
            ))}
          {r.status === 'PENDIENTE' && (
            <button
              className="cancel"
              aria-label={'Anular pedido ' + r.id.slice(0, 8)}
              onClick={() => setAction({ record: r, type: 'cancel' })}
            >
              <CircleX size={18} />
            </button>
          )}
          {r.status === 'CONFIRMADO' && r.fulfillmentStatus !== 'ENTREGADO' && (
            <button
              className="fulfillment"
              aria-label={'Avanzar entrega del pedido ' + r.id.slice(0, 8)}
              title={fulfillmentLabels[nextDelivery(r)]}
              onClick={() => setAction({ record: r, type: 'fulfillment' })}
            >
              <Truck size={18} />
            </button>
          )}
        </div>
      ),
    },
  ];
  return (
    <>
      {module === 'compras' && (
        <div className="purchases-view">
          <header className="purchases-hero">
            <div className="purchases-hero-title">
              <span>GESTIÓN DE COMPRAS</span>
              <h1>Compras</h1>
              <p>Registra tus compras, controla pedidos y mantén tu inventario abastecido.</p>
            </div>
            <div className="purchases-banner">
              <span className="purchases-banner-icon">
                <ShoppingBag size={37} />
              </span>
              <strong>
                Gestiona tus
                <br />
                <em>compras y proveedores</em>
              </strong>
            </div>
          </header>
          <div className="purchases-stats">
            {[
              ['Operaciones registradas', d.records.length, ShoppingBag],
              [
                'Importe total',
                money(
                  d.records
                    .filter((record: any) => record.status !== 'ANULADA')
                    .reduce((sum: number, record: any) => sum + record.total, 0),
                ),
                Box,
              ],
              [
                'Pedidos pendientes',
                d.records.filter((record: any) => record.status === 'PENDIENTE').length,
                Truck,
              ],
              [
                'Proveedores activos',
                suppliers?.filter((supplier) => supplier.active).length || 0,
                Users,
              ],
            ].map(([label, value, Icon]: any, index) => (
              <article className={'purchases-stat purchases-stat-' + index} key={label}>
                <span className="purchases-stat-icon">
                  <Icon size={28} />
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </div>
          <section className="purchases-panel">
            <div className="purchases-panel-top">
              <div className="purchases-tabs">
                {[
                  ['all', 'Todas', List],
                  ['PENDIENTE', 'Pendientes', Clock3],
                  ['RECIBIDA', 'Recibidas', Check],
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
              <div className="purchases-panel-actions">
                <ExportButton rows={rows} name="compras" />
                <button className="btn primary" onClick={() => openPurchase()}>
                  <Plus size={21} />
                  Nueva compra
                </button>
              </div>
            </div>
            <div className="purchases-filters">
              <SearchInput
                value={term}
                onChange={setTerm}
                placeholder="Buscar por proveedor, código de compra o producto…"
              />
              <label>
                Fecha:{' '}
                <select
                  aria-label="Filtrar compras por fecha"
                  value={dateRange}
                  onChange={(event) => setDateRange(event.target.value)}
                >
                  <option value="all">Todas</option>
                  <option value="7">Últimos 7 días</option>
                  <option value="30">Últimos 30 días</option>
                </select>
              </label>
              <label>
                Estado:{' '}
                <select
                  aria-label="Filtrar compras por estado"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="PENDIENTE">Pendientes</option>
                  <option value="RECIBIDA">Recibidas</option>
                  <option value="ANULADA">Anuladas</option>
                </select>
              </label>
            </div>
            <DataTable
              key={[status, term, dateRange].join('|')}
              rows={rows}
              columns={purchaseColumns}
              pageSize={5}
              numberedPagination
              emptyText="Registra tu primera compra"
            />
          </section>
        </div>
      )}
      {module === 'ventas' && (
        <div className="sales-view">
          <header className="sales-hero">
            <div className="sales-hero-title">
              <span>GESTIÓN COMERCIAL</span>
              <h1>Ventas</h1>
              <p>Registra, controla y supervisa cada venta confirmada de tu tienda.</p>
            </div>
            <div className="sales-banner">
              <span className="sales-banner-icon">
                <ShoppingBag size={36} />
              </span>
              <strong>
                Controla tus
                <br />
                <em>ventas en tiempo real</em>
              </strong>
            </div>
          </header>
          <div className="sales-stats">
            {[
              ['Ventas registradas', d.records.length, ShoppingBag],
              ['Ingresos confirmados', money(confirmedRevenue), Box],
              [
                'Ventas anuladas',
                d.records.filter((record: any) => record.status === 'ANULADA').length,
                CircleX,
              ],
              [
                'Ticket promedio',
                money(
                  confirmedSales.length ? Math.round(confirmedRevenue / confirmedSales.length) : 0,
                ),
                Users,
              ],
            ].map(([label, value, Icon]: any, index) => (
              <article className={'sales-stat sales-stat-' + index} key={label}>
                <span className="sales-stat-icon">
                  <Icon size={29} />
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </div>
          <section className="sales-panel">
            <div className="sales-panel-top">
              <div className="sales-tabs">
                {[
                  ['all', `Todas (${d.records.length})`, List],
                  ['CONFIRMADA', `Confirmadas (${confirmedSales.length})`, Check],
                  [
                    'ANULADA',
                    `Anuladas (${d.records.filter((record: any) => record.status === 'ANULADA').length})`,
                    CircleX,
                  ],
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
              <div className="sales-panel-actions">
                <ExportButton rows={rows} name="ventas" />
                <button
                  className="btn primary"
                  onClick={() => {
                    setOpen(true);
                    setParty('');
                    setPayment('EFECTIVO');
                    setLines([{ productId: '', quantity: 1, cost: '', expiresAt: '' }]);
                    setFormError('');
                  }}
                >
                  <Plus size={21} />
                  Nueva venta
                </button>
              </div>
            </div>
            <div className="sales-filters">
              <SearchInput
                value={term}
                onChange={setTerm}
                placeholder="Buscar por operación, cliente o producto…"
              />
              <label>
                Fecha:{' '}
                <select
                  aria-label="Filtrar ventas por fecha"
                  value={dateRange}
                  onChange={(event) => setDateRange(event.target.value)}
                >
                  <option value="all">Todas</option>
                  <option value="7">Últimos 7 días</option>
                  <option value="30">Últimos 30 días</option>
                </select>
              </label>
              <label>
                Estado:{' '}
                <select
                  aria-label="Filtrar ventas por estado"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="CONFIRMADA">Confirmadas</option>
                  <option value="ANULADA">Anuladas</option>
                </select>
              </label>
            </div>
            <DataTable
              key={[status, term, dateRange].join('|')}
              rows={rows}
              columns={salesColumns}
              pageSize={5}
              numberedPagination
              emptyText="Registra tu primera venta"
            />
          </section>
        </div>
      )}
      {module === 'pedidos' && (
        <div className="orders-view">
          <header className="orders-hero">
            <div className="orders-hero-title">
              <span>GESTIÓN DE PEDIDOS</span>
              <h1>Pedidos web</h1>
              <p>Solicitudes de clientes, listas para revisar y confirmar.</p>
            </div>
            <div className="orders-banner">
              <span className="orders-banner-icon">
                <Store size={38} />
              </span>
              <strong>
                Gestiona los pedidos
                <br />
                <em>de tu tienda online</em>
              </strong>
            </div>
          </header>
          <div className="orders-stats">
            {[
              ['Operaciones registradas', d.records.length, ShoppingBag],
              [
                'Importe solicitado',
                money(
                  d.records
                    .filter((record: any) => record.status !== 'ANULADO')
                    .reduce((sum: number, record: any) => sum + record.total, 0),
                ),
                Coins,
              ],
              ['Pendientes', orderCounts.pending, Clock3],
              ['Confirmados', orderCounts.confirmed, Check],
            ].map(([label, value, Icon]: any, index) => (
              <article className={'orders-stat orders-stat-' + index} key={label}>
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
          <section className="orders-panel">
            <div className="orders-panel-top">
              <div className="orders-tabs">
                {[
                  ['all', `Todos (${d.records.length})`, List],
                  ['PENDIENTE', `Pendientes (${orderCounts.pending})`, Clock3],
                  ['CONFIRMADO', `Confirmados (${orderCounts.confirmed})`, Check],
                  ['ANULADO', `Cancelados (${orderCounts.cancelled})`, CircleX],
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
              <div className="orders-panel-actions">
                <ExportButton rows={rows} name="pedidos-web" />
                <button
                  className="btn primary"
                  onClick={() => {
                    setOrderCustomer({ name: '', phone: '', email: '', address: '' });
                    setLines([{ productId: '', quantity: 1, cost: '', expiresAt: '' }]);
                    setFormError('');
                    setOpen(true);
                  }}
                >
                  <Plus size={21} />
                  Nuevo pedido
                </button>
              </div>
            </div>
            <div className="orders-filters">
              <SearchInput
                value={term}
                onChange={setTerm}
                placeholder="Buscar por código, cliente o producto…"
              />
              <label>
                Fecha:{' '}
                <select
                  aria-label="Filtrar pedidos por fecha"
                  value={dateRange}
                  onChange={(event) => setDateRange(event.target.value)}
                >
                  <option value="all">Todas</option>
                  <option value="7">Últimos 7 días</option>
                  <option value="30">Últimos 30 días</option>
                </select>
              </label>
              <label>
                Estado:{' '}
                <select
                  aria-label="Filtrar pedidos por estado"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="PENDIENTE">Pendientes</option>
                  <option value="CONFIRMADO">Confirmados</option>
                  <option value="ANULADO">Cancelados</option>
                </select>
              </label>
            </div>
            <DataTable
              key={[status, term, dateRange].join('|')}
              rows={rows}
              columns={orderColumns}
              pageSize={5}
              numberedPagination
              emptyText="Los pedidos de la tienda aparecerán aquí"
              recordLabel="pedidos"
            />
          </section>
        </div>
      )}
      {open && module === 'pedidos' && (
        <Modal wide title="Nuevo pedido web" onClose={() => !busy && setOpen(false)}>
          <form onSubmit={createOrderRecord}>
            <div className="form-grid">
              <label>
                Cliente
                <input
                  required
                  minLength={2}
                  value={orderCustomer.name}
                  onChange={(event) =>
                    setOrderCustomer({ ...orderCustomer, name: event.target.value })
                  }
                  placeholder="Nombre del cliente"
                />
              </label>
              <label>
                Teléfono
                <input
                  required
                  type="tel"
                  pattern="\+?[0-9 ]{9,16}"
                  value={orderCustomer.phone}
                  onChange={(event) =>
                    setOrderCustomer({ ...orderCustomer, phone: event.target.value })
                  }
                  placeholder="Número de contacto"
                />
              </label>
              <label>
                Correo (opcional)
                <input
                  type="email"
                  value={orderCustomer.email}
                  onChange={(event) =>
                    setOrderCustomer({ ...orderCustomer, email: event.target.value })
                  }
                  placeholder="correo@ejemplo.com"
                />
              </label>
              <label>
                Dirección (opcional)
                <input
                  value={orderCustomer.address}
                  onChange={(event) =>
                    setOrderCustomer({ ...orderCustomer, address: event.target.value })
                  }
                  placeholder="Dirección de entrega"
                />
              </label>
            </div>
            <div className="form-section-title">
              <h3>Productos</h3>
              <button
                type="button"
                className="btn tiny secondary"
                onClick={() =>
                  setLines([...lines, { productId: '', quantity: 1, cost: '', expiresAt: '' }])
                }
              >
                <Plus size={15} />
                Añadir línea
              </button>
            </div>
            <div className="operation-lines">
              {lines.map((line, index) => (
                <div className="operation-line" key={index}>
                  <label>
                    Producto
                    <select
                      required
                      value={line.productId}
                      onChange={(event) => change(index, 'productId', event.target.value)}
                    >
                      <option value="">Seleccionar producto</option>
                      {products
                        ?.filter((item) => item.active)
                        .map((item) => (
                          <option value={item.id} key={item.id}>
                            {item.name} · {item.availableStock} disponibles
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Cantidad
                    <input
                      required
                      type="number"
                      min={1}
                      max={100000}
                      step="1"
                      value={line.quantity}
                      onChange={(event) => change(index, 'quantity', Number(event.target.value))}
                    />
                  </label>
                  <div className="line-total">
                    <small>Subtotal</small>
                    <strong>{money((product(line.productId)?.price || 0) * line.quantity)}</strong>
                  </div>
                  <button
                    type="button"
                    className="icon-button danger"
                    disabled={lines.length === 1}
                    aria-label="Quitar línea"
                    onClick={() => setLines(lines.filter((_, position) => position !== index))}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
            <div className="operation-total">
              <span>Total del pedido</span>
              <strong>{money(total)}</strong>
            </div>
            <p className="form-note">
              El pedido quedará pendiente hasta que se confirme el pago y la venta.
            </p>
            {formError && <p className="field-error">{formError}</p>}
            <div className="form-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => setOpen(false)}
              >
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Registrar pedido'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {open && module !== 'pedidos' && (
        <Modal
          wide
          title={
            editingRecord
              ? 'Editar compra pendiente'
              : 'Nueva ' + (module === 'compras' ? 'compra' : 'venta')
          }
          onClose={() => !busy && setOpen(false)}
        >
          <form onSubmit={create}>
            <div className="form-grid">
              <label>
                {module === 'compras' ? 'Proveedor' : 'Cliente (opcional)'}
                <select
                  value={party}
                  onChange={(e) => setParty(e.target.value)}
                  required={module === 'compras'}
                >
                  <option value="">
                    {module === 'compras' ? 'Seleccionar proveedor' : 'Venta al público'}
                  </option>
                  {(module === 'compras' ? suppliers : customers)
                    ?.filter((x) => x.active)
                    .map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </label>
              {module === 'ventas' && (
                <label>
                  Medio de pago
                  <select value={payment} onChange={(e) => setPayment(e.target.value)}>
                    <option>EFECTIVO</option>
                    <option>YAPE</option>
                    <option>TARJETA</option>
                  </select>
                </label>
              )}
            </div>
            <div className="form-section-title">
              <h3>Detalle de productos</h3>
              <button
                type="button"
                className="btn tiny secondary"
                onClick={() =>
                  setLines([...lines, { productId: '', quantity: 1, cost: '', expiresAt: '' }])
                }
              >
                <Plus size={15} />
                Añadir línea
              </button>
            </div>
            <div className="operation-lines">
              {lines.map((l, i) => (
                <div
                  className={'operation-line ' + (module === 'compras' ? 'purchase-line' : '')}
                  key={i}
                >
                  <label>
                    Producto
                    <select
                      required
                      value={l.productId}
                      onChange={(e) => change(i, 'productId', e.target.value)}
                    >
                      <option value="">Seleccionar producto</option>
                      {products
                        ?.filter((p) => p.active)
                        .map((p) => (
                          <option value={p.id} key={p.id}>
                            {p.name}
                            {module === 'ventas' ? ` · ${p.availableStock} disponibles` : ''}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Cantidad
                    <input
                      required
                      type="number"
                      min={1}
                      max={100000}
                      step="1"
                      value={l.quantity}
                      onChange={(e) => change(i, 'quantity', Number(e.target.value))}
                    />
                  </label>
                  {module === 'compras' ? (
                    <>
                      <label>
                        Costo S/
                        <input
                          required
                          type="number"
                          min={0}
                          max={1000000}
                          step=".01"
                          value={l.cost}
                          onChange={(e) => change(i, 'cost', e.target.value)}
                        />
                      </label>
                      <label>
                        Vence (opcional)
                        <input
                          type="date"
                          value={l.expiresAt}
                          onChange={(e) => change(i, 'expiresAt', e.target.value)}
                        />
                      </label>
                    </>
                  ) : (
                    <div className="line-total">
                      <small>Subtotal</small>
                      <strong>{money((product(l.productId)?.price || 0) * l.quantity)}</strong>
                    </div>
                  )}
                  <button
                    type="button"
                    className="icon-button danger"
                    disabled={lines.length === 1}
                    onClick={() => setLines(lines.filter((_, j) => i !== j))}
                    aria-label="Quitar línea"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
            <div className="operation-total">
              <span>Total de {module === 'compras' ? 'compra' : 'venta'}</span>
              <strong>{money(total)}</strong>
            </div>
            <div className="form-note">
              {module === 'compras'
                ? 'Registrar la compra no aumenta el stock. Usa “Recibir” cuando lleguen los productos.'
                : 'El servidor valida existencias, recalcula el precio y descuenta los lotes con vencimiento más cercano.'}
            </div>
            {formError && <p className="field-error">{formError}</p>}
            <div className="form-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => setOpen(false)}
              >
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy
                  ? 'Guardando…'
                  : editingRecord
                    ? 'Guardar cambios'
                    : 'Registrar ' + (module === 'compras' ? 'compra' : 'venta')}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal
          title={'Detalle #' + detail.id.slice(0, 8).toUpperCase()}
          onClose={() => setDetail(null)}
        >
          <div className="detail-operation-header">
            <Status value={detail.status} />
            <span>{dateLabel(detail.createdAt)}</span>
          </div>
          {module === 'pedidos' && (
            <div className="order-contact">
              <h3>{detail.customerName}</h3>
              <p>
                {detail.phone} · {detail.email || 'Sin correo'}
              </p>
              <p>{detail.address || 'Entrega a coordinar'}</p>
            </div>
          )}
          <div className="detail-operation-lines">
            {d.items
              .filter(
                (i: any) =>
                  i[
                    kind === 'purchases' ? 'purchaseId' : kind === 'sales' ? 'saleId' : 'orderId'
                  ] === detail.id,
              )
              .map((i: any) => (
                <div key={i.id}>
                  <span>
                    {product(i.productId)?.name || i.productId}
                    <small>
                      {i.quantity} × {money(i.price ?? i.cost)}
                    </small>
                  </span>
                  <strong>{money(i.quantity * (i.price ?? i.cost))}</strong>
                </div>
              ))}
          </div>
          <div className="operation-total">
            <span>Total registrado</span>
            <strong>{money(detail.total)}</strong>
          </div>
          {module === 'ventas' && (
            <p className="form-note">
              Registro interno de venta. No es una boleta o factura electrónica SUNAT.
            </p>
          )}
        </Modal>
      )}
      {action && (
        <Modal
          title={
            action.type === 'receive'
              ? 'Confirmar recepción'
              : action.type === 'confirm'
                ? 'Confirmar venta del pedido'
                : action.type === 'fulfillment'
                  ? 'Actualizar preparación y entrega'
                  : 'Anular operación'
          }
          onClose={() => !busy && setAction(null)}
        >
          <p className="confirm-copy">
            {action.type === 'receive'
              ? 'Los productos se ingresarán como nuevos lotes y aumentarán el stock.'
              : action.type === 'confirm'
                ? 'Se creará una venta con los precios guardados del pedido y se descontará el stock disponible. Registra la confirmación después de verificar el pago.'
                : action.type === 'fulfillment'
                  ? `El cliente verá el nuevo estado: ${fulfillmentLabels[nextDelivery(action.record)]}. Confirma solo cuando se haya completado esta etapa.`
                  : module === 'compras'
                    ? 'Se anulará la compra pendiente. No se modificará el stock.'
                    : module === 'ventas'
                      ? 'Se anulará la venta y se devolverán las unidades a sus lotes originales.'
                      : 'Se anulará el pedido. No se modificará el stock.'}
          </p>
          <div className="operation-total">
            <span>Importe registrado</span>
            <strong>{money(action.record.total)}</strong>
          </div>
          <div className="form-actions">
            <button className="btn secondary" disabled={busy} onClick={() => setAction(null)}>
              Volver
            </button>
            <button className="btn primary" disabled={busy} onClick={perform}>
              {busy ? 'Procesando…' : 'Confirmar operación'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
