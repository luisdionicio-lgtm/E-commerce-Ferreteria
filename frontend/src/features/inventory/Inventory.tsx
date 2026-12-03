import { useState } from 'react';
import {
  Boxes,
  SlidersHorizontal,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  TriangleAlert,
  Layers3,
  Package,
  ArrowLeftRight,
  Warehouse,
  History,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useResource, useApp, money, dateLabel } from '../../state/context';
import {
  PageHeader,
  DataTable,
  Modal,
  Status,
  Loading,
  ErrorBox,
  SearchInput,
  ExportButton,
} from '../../components/ui';
import { send } from '../../services/api';
import { toast } from 'sonner';
export function Inventory() {
  const { data: d, loading, error } = useResource('/admin/inventory');
  const { reload } = useApp();
  const [tab, setTab] = useState('products');
  const [term, setTerm] = useState('');
  const [low, setLow] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockState, setStockState] = useState('all');
  const [adjust, setAdjust] = useState<any>(null);
  const [defaultDelta, setDefaultDelta] = useState<number | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const product = (id: string) => d.products.find((p: any) => p.id === id);
  const lot = (id: string) => d.lots.find((p: any) => p.id === id);
  const categories = [
    ...new Map(d.products.map((p: any) => [p.categoryId, p.category])).entries(),
  ] as [string, string][];
  const openAdjust = (row: any, delta?: number) => {
    setAdjust(row);
    setDefaultDelta(delta);
    setFormError('');
  };
  const rows = (tab === 'products' ? d.products : tab === 'lots' ? d.lots : d.movements).filter(
    (r: any) =>
      JSON.stringify({
        ...r,
        name: r.name || product(r.productId)?.name,
        sku: r.sku || product(r.productId)?.sku,
      })
        .toLowerCase()
        .includes(term.toLowerCase()) &&
      (!low || tab !== 'products' || r.availableStock <= r.minStock) &&
      (tab !== 'products' || categoryFilter === 'all' || r.categoryId === categoryFilter) &&
      (tab !== 'products' ||
        stockState === 'all' ||
        (stockState === 'available'
          ? r.availableStock > r.minStock
          : stockState === 'low'
            ? r.availableStock > 0 && r.availableStock <= r.minStock
            : r.availableStock === 0)),
  );
  const cols =
    tab === 'products'
      ? [
          {
            label: 'Producto',
            render: (p: any) => (
              <div className="product-cell">
                <img src={p.image} alt="" />
                <div>
                  <strong>{p.name}</strong>
                  <small>{p.sku}</small>
                </div>
              </div>
            ),
          },
          { label: 'Stock total', render: (p: any) => <strong>{p.stock}</strong> },
          { label: 'Stock vendible', render: (p: any) => <strong>{p.availableStock}</strong> },
          { label: 'Mínimo', render: (p: any) => p.minStock },
          {
            label: 'Estado',
            render: (p: any) => (
              <Status
                value={
                  !p.availableStock
                    ? 'Agotado'
                    : p.availableStock <= p.minStock
                      ? 'Stock bajo'
                      : 'Disponible'
                }
              />
            ),
          },
          {
            label: 'Último movimiento',
            render: (p: any) => {
              const recent = d.movements.find((movement: any) => movement.productId === p.id);
              return recent ? (
                <span className="inventory-recent">
                  <CalendarClock size={16} />
                  {dateLabel(recent.createdAt)}
                  <small className={recent.quantity >= 0 ? 'in' : 'out'}>
                    {recent.quantity >= 0 ? 'Ingreso' : 'Salida'}
                  </small>
                </span>
              ) : (
                <span className="inventory-recent">Sin movimientos</span>
              );
            },
          },
          {
            label: 'Acciones',
            render: (p: any) => {
              const today = new Date().toISOString().slice(0, 10);
              const selected =
                d.lots.find(
                  (item: any) =>
                    item.productId === p.id && (!item.expiresAt || item.expiresAt >= today),
                ) || d.lots.find((item: any) => item.productId === p.id);
              return (
                <div className="inventory-actions">
                  <button
                    aria-label={'Ajustar stock de ' + p.name}
                    disabled={!selected}
                    onClick={() => openAdjust(selected)}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className="history"
                    aria-label={'Ver movimientos de ' + p.name}
                    onClick={() => {
                      setTab('movements');
                      setTerm(p.name);
                    }}
                  >
                    <History size={17} />
                  </button>
                  <button
                    className="add"
                    aria-label={'Agregar stock a ' + p.name}
                    disabled={!selected}
                    onClick={() => openAdjust(selected, 1)}
                  >
                    <Plus size={19} />
                  </button>
                  <button
                    className="remove"
                    aria-label={'Registrar salida de ' + p.name}
                    disabled={!selected || selected.quantity === 0}
                    onClick={() => openAdjust(selected, -1)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              );
            },
          },
        ]
      : tab === 'lots'
        ? [
            { label: 'Lote', render: (r: any) => <span className="mono">{r.code}</span> },
            { label: 'Producto', render: (r: any) => product(r.productId)?.name },
            { label: 'Cantidad', render: (r: any) => <strong>{r.quantity}</strong> },
            { label: 'Costo unitario', render: (r: any) => money(r.cost) },
            {
              label: 'Vencimiento',
              render: (r: any) => (r.expiresAt ? dateLabel(r.expiresAt) : 'No aplica'),
            },
            {
              label: 'Acción',
              render: (r: any) => (
                <button
                  className="btn tiny secondary"
                  onClick={() => {
                    openAdjust(r);
                  }}
                >
                  <SlidersHorizontal size={15} />
                  Ajustar
                </button>
              ),
            },
          ]
        : [
            { label: 'Fecha', render: (r: any) => dateLabel(r.createdAt) },
            {
              label: 'Producto / lote',
              render: (r: any) => (
                <div>
                  <strong>{product(r.productId)?.name}</strong>
                  <small className="cell-sub">{lot(r.lotId)?.code}</small>
                </div>
              ),
            },
            {
              label: 'Tipo',
              render: (r: any) => (
                <span className={'movement-type ' + (r.quantity > 0 ? 'positive' : 'negative')}>
                  {r.quantity > 0 ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}{' '}
                  {r.type.toLowerCase()}
                </span>
              ),
            },
            {
              label: 'Cantidad',
              render: (r: any) => (
                <strong className={r.quantity > 0 ? 'green-text' : 'orange-text'}>
                  {r.quantity > 0 ? '+' : ''}
                  {r.quantity}
                </strong>
              ),
            },
            { label: 'Motivo', render: (r: any) => r.reason },
            {
              label: 'Responsable',
              render: (r: any) => <span className="mono">{r.userId.slice(0, 8)}</span>,
            },
          ];
  return (
    <div className="inventory-view">
      <header className="inventory-hero">
        <div className="inventory-hero-title">
          <span>ALMACÉN E INVENTARIO</span>
          <h1>Inventario</h1>
          <p>Controla el stock de tus productos y mantén tu tienda siempre abastecida.</p>
        </div>
        <div className="inventory-banner">
          <strong>
            Control de stock
            <br />
            <em>en tiempo real</em>
          </strong>
        </div>
      </header>
      <div className="inventory-stats">
        {[
          ['Unidades totales', d.lots.reduce((n: number, l: any) => n + l.quantity, 0), Package],
          ['Lotes registrados', d.lots.length, Warehouse],
          [
            'Productos bajo mínimo',
            d.products.filter((p: any) => p.availableStock <= p.minStock && p.active).length,
            TriangleAlert,
          ],
          ['Movimientos', d.movements.length, ArrowLeftRight],
        ].map(([label, value, Icon]: any, index) => (
          <article className={'inventory-stat inventory-stat-' + index} key={label}>
            <span className="inventory-stat-icon">
              <Icon size={29} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>
      <section className="inventory-panel">
        <div className="inventory-panel-top">
          <div className="inventory-tabs">
            {[
              ['products', 'Existencias', Layers3],
              ['lots', 'Lotes', Warehouse],
              ['movements', 'Movimientos', ArrowLeftRight],
            ].map(([key, label, Icon]: any) => (
              <button
                key={key}
                className={tab === key ? 'active' : ''}
                onClick={() => {
                  setTab(key);
                  setTerm('');
                }}
              >
                <Icon size={21} />
                {label}
              </button>
            ))}
          </div>
          <div className="inventory-panel-actions">
            <ExportButton rows={rows} name={'inventario-' + tab} />
            <button
              className="btn primary"
              onClick={() => {
                setTab('lots');
                setTerm('');
              }}
            >
              <SlidersHorizontal size={18} />
              Ajustar stock
            </button>
          </div>
        </div>
        <div className="inventory-filters">
          <SearchInput value={term} onChange={setTerm} placeholder="Buscar producto, SKU o lote…" />
          {tab === 'products' && (
            <>
              <label className="inventory-select">
                Categoría:{' '}
                <select
                  aria-label="Filtrar por categoría"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">Todas</option>
                  {categories.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="inventory-select">
                Estado:{' '}
                <select
                  aria-label="Filtrar por estado de stock"
                  value={stockState}
                  onChange={(event) => setStockState(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="available">Disponible</option>
                  <option value="low">Stock bajo</option>
                  <option value="out">Agotado</option>
                </select>
              </label>
              <label className="inventory-low">
                <input
                  type="checkbox"
                  checked={low}
                  onChange={(event) => setLow(event.target.checked)}
                />
                Solo stock bajo
              </label>
            </>
          )}
        </div>
        <DataTable
          key={[tab, term, categoryFilter, stockState, low].join('|')}
          rows={rows}
          columns={cols}
          pageSize={5}
          numberedPagination
        />
      </section>
      {adjust && (
        <Modal title="Ajustar existencias" onClose={() => !busy && setAdjust(null)}>
          <div className="adjust-info">
            <Boxes size={23} />
            <div>
              <strong>{product(adjust.productId)?.name}</strong>
              <p>
                Lote {adjust.code} · Stock actual: {adjust.quantity}
              </p>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              setBusy(true);
              setFormError('');
              try {
                await send('/admin/inventory/adjustments', {
                  lotId: adjust.id,
                  delta: Number(f.delta),
                  reason: f.reason,
                });
                toast.success('Stock ajustado');
                setAdjust(null);
                reload();
              } catch (e: any) {
                setFormError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {d.lots.filter((item: any) => item.productId === adjust.productId).length > 1 && (
              <label>
                Lote a ajustar
                <select value={adjust.id} onChange={(event) => setAdjust(lot(event.target.value))}>
                  {d.lots
                    .filter((item: any) => item.productId === adjust.productId)
                    .map((item: any) => (
                      <option value={item.id} key={item.id}>
                        {item.code} · {item.quantity} uds.
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label>
              Cantidad a sumar o restar
              <input
                type="number"
                step="1"
                min={-adjust.quantity}
                max={100000}
                name="delta"
                defaultValue={defaultDelta}
                required
                placeholder="Ejemplo: +5 o -2"
              />
            </label>
            <label>
              Motivo del ajuste
              <textarea
                rows={3}
                name="reason"
                required
                minLength={5}
                maxLength={500}
                placeholder="Indica por qué se corrige el stock"
              />
            </label>
            {formError && <p className="field-error">{formError}</p>}
            <div className="form-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => setAdjust(null)}
              >
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Confirmar ajuste'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Expirations() {
  const { data: d, loading, error } = useResource('/admin/dashboard');
  const [status, setStatus] = useState('all');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const rows = d.expiring.filter(
    (r: any) => status === 'all' || (status === 'expired' ? r.expired : !r.expired),
  );
  return (
    <>
      <PageHeader
        title="Vencimientos"
        subtitle="Detecta lotes próximos a vencer y evita vender productos vencidos."
      >
        <ExportButton rows={rows} name="vencimientos" />
      </PageHeader>
      <div className="expiry-banner">
        <CalendarClock size={28} />
        <div>
          <h3>La fecha pertenece al lote.</h3>
          <p>
            Se muestran lotes con unidades y vencimiento dentro de 60 días, incluidos los vencidos.
            Los vencidos se excluyen del stock vendible.
          </p>
        </div>
      </div>
      <div className="mini-stats three">
        <div>
          <span>Lotes por revisar</span>
          <strong>{d.expiring.length}</strong>
        </div>
        <div>
          <span>Ya vencidos</span>
          <strong className="orange-text">{d.expiring.filter((x: any) => x.expired).length}</strong>
        </div>
        <div>
          <span>Próximos a vencer</span>
          <strong>{d.expiring.filter((x: any) => !x.expired).length}</strong>
        </div>
      </div>
      <section className="panel">
        <div className="table-toolbar">
          <div className="table-tabs">
            {[
              ['all', 'Todos'],
              ['upcoming', 'Próximos'],
              ['expired', 'Vencidos'],
            ].map(([k, l]) => (
              <button key={k} className={status === k ? 'active' : ''} onClick={() => setStatus(k)}>
                {l}
              </button>
            ))}
          </div>
          <span className="table-hint">
            <TriangleAlert size={15} />
            Prioriza el lote con vencimiento más cercano
          </span>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { label: 'Producto', render: (r: any) => <strong>{r.product}</strong> },
            { label: 'Lote', render: (r: any) => <span className="mono">{r.code}</span> },
            { label: 'Unidades', render: (r: any) => r.quantity },
            { label: 'Vencimiento', render: (r: any) => dateLabel(r.expiresAt) },
            {
              label: 'Días restantes',
              render: (r: any) =>
                Math.ceil((new Date(r.expiresAt + 'T23:59:59').getTime() - Date.now()) / 86400000),
            },
            {
              label: 'Estado',
              render: (r: any) => <Status value={r.expired ? 'Vencido' : 'Próximo a vencer'} />,
            },
          ]}
          emptyText="No hay vencimientos próximos"
        />
      </section>
    </>
  );
}
