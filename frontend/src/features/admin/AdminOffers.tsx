import { useMemo, useState } from 'react';
import {
  BadgePercent,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  ListFilter,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBox, Loading, Modal, SearchInput } from '../../components/ui';
import { money, type Product, useApp, useResource } from '../../state/context';
import { send } from '../../services/api';
import { Link } from '../../state/navigation';

const discountOptions = [0, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80];
const pageSize = 5;

export default function AdminOffers() {
  const { reload } = useApp();
  const { data, loading, error } = useResource<Product[]>('/admin/products');
  const [term, setTerm] = useState('');
  const [scope, setScope] = useState<'all' | 'active' | 'inactive'>('all');
  const [minimum, setMinimum] = useState(0);
  const [advanced, setAdvanced] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [removing, setRemoving] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [productId, setProductId] = useState('');
  const [discount, setDiscount] = useState(10);
  const [busy, setBusy] = useState(false);

  const offers = useMemo(
    () =>
      (data || [])
        .filter((product) => product.discount > 0)
        .sort((left, right) => left.sku.localeCompare(right.sku, 'es', { numeric: true })),
    [data],
  );
  const rows = useMemo(
    () =>
      offers.filter((product) => {
        const matchesTerm = [product.name, product.brand, product.sku, product.category]
          .join(' ')
          .toLocaleLowerCase('es-PE')
          .includes(term.toLocaleLowerCase('es-PE'));
        const matchesState =
          scope === 'all' || (scope === 'active' ? product.active : !product.active);
        return matchesTerm && matchesState && product.discount >= minimum;
      }),
    [offers, term, scope, minimum],
  );
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, maxPage);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const available = (data || []).filter((product) => product.active && product.discount === 0);
  const activeOffers = offers.filter((product) => product.active).length;
  const topDiscount = Math.max(0, ...offers.map((product) => product.discount));

  const saveDiscount = async (product: Product, value: number) => {
    setBusy(true);
    try {
      await send(
        '/admin/products/' + product.id,
        {
          name: product.name,
          sku: product.sku,
          brand: product.brand,
          categoryId: product.categoryId,
          price: product.price,
          minStock: product.minStock,
          unit: product.unit,
          image: product.image,
          description: product.description,
          active: product.active,
          featured: product.featured,
          discount: value,
        },
        'PATCH',
      );
      toast.success(value ? 'Oferta de ' + value + '% publicada' : 'Oferta retirada');
      reload();
      setEditing(null);
      setRemoving(null);
      setCreating(false);
    } catch (cause: any) {
      toast.error(cause.message || 'No se pudo actualizar la oferta');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  return (
    <section className="offers-view">
      <header className="offers-hero">
        <div className="offers-hero-title">
          <span>CATÁLOGO COMERCIAL</span>
          <h1>Ofertas</h1>
          <p>Gestiona las promociones, descuentos y campañas de tu tienda.</p>
        </div>
        <div className="offers-banner">
          <div className="offers-banner-copy">
            <BadgePercent size={49} />
            <strong>
              Gestiona tus
              <br />
              <em>ofertas especiales</em>
            </strong>
            <span>
              HASTA
              <br />
              <b>-{topDiscount}%</b>
            </span>
          </div>
        </div>
      </header>

      <div className="offers-stats">
        <article>
          <span className="offers-stat-icon">
            <Tag size={26} />
          </span>
          <div>
            <small>Ofertas publicadas</small>
            <strong>{activeOffers}</strong>
          </div>
        </article>
        <article>
          <span className="offers-stat-icon">
            <BadgePercent size={27} />
          </span>
          <div>
            <small>Mayor descuento</small>
            <strong>{topDiscount}%</strong>
          </div>
        </article>
        <article>
          <span className="offers-stat-icon">
            <Eye size={27} />
          </span>
          <div>
            <small>Visualizaciones</small>
            <strong>—</strong>
            <i>Sin medición</i>
          </div>
        </article>
        <article>
          <span className="offers-stat-icon">
            <ShoppingCart size={27} />
          </span>
          <div>
            <small>Ventas en ofertas</small>
            <strong>—</strong>
            <i>Sin medición</i>
          </div>
        </article>
        <button
          className="offers-new"
          onClick={() => {
            setProductId(available[0]?.id || '');
            setDiscount(10);
            setCreating(true);
          }}
          disabled={!available.length}
        >
          <Plus size={22} />
          Nueva oferta
        </button>
      </div>

      <div className="offers-toolbar">
        <SearchInput
          value={term}
          onChange={(value) => {
            setTerm(value);
            setPage(1);
          }}
          placeholder="Buscar oferta por producto, nombre o SKU…"
        />
        <label className="offers-filter">
          <span>Estado:</span>
          <select
            aria-label="Filtrar ofertas por estado"
            value={scope}
            onChange={(event) => {
              setScope(event.target.value as typeof scope);
              setPage(1);
            }}
          >
            <option value="all">Todos</option>
            <option value="active">Activas</option>
            <option value="inactive">Inactivas</option>
          </select>
        </label>
        <span
          className="offers-filter offers-period"
          title="Las ofertas actuales no tienen fechas de vigencia"
        >
          <CalendarDays size={18} />
          Vigencia: Sin programación
        </span>
        <button
          className={'offers-advanced-button ' + (advanced ? 'active' : '')}
          onClick={() => setAdvanced(!advanced)}
          aria-label="Filtros avanzados"
          aria-expanded={advanced}
        >
          <ListFilter size={20} />
        </button>
      </div>
      {advanced && (
        <div className="offers-advanced">
          <label>
            Descuento mínimo
            <select
              aria-label="Descuento mínimo"
              value={minimum}
              onChange={(event) => {
                setMinimum(Number(event.target.value));
                setPage(1);
              }}
            >
              {discountOptions.map((value) => (
                <option key={value} value={value}>
                  {value}%
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="offers-table-wrap">
        <table className="offers-table">
          <thead>
            <tr>
              <th>Oferta</th>
              <th>Descuento</th>
              <th>Precio actual</th>
              <th>Vigencia</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((product) => {
              const original = Math.round(product.price / (1 - product.discount / 100));
              return (
                <tr key={product.id}>
                  <td>
                    <div className="offers-product">
                      <img src={product.image} alt="" />
                      <div>
                        <strong>{product.name}</strong>
                        <small>SKU: {product.sku}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="offers-discount">-{product.discount}%</span>
                  </td>
                  <td>
                    <strong className="offers-price">{money(product.price)}</strong>
                    <del>{money(original)}</del>
                  </td>
                  <td>
                    <span className="offers-vigency">
                      <CalendarDays size={17} />
                      Sin fecha límite
                    </span>
                  </td>
                  <td>
                    <span className={'offers-status ' + (product.active ? 'active' : 'inactive')}>
                      {product.active ? <Check size={16} /> : <X size={16} />}{' '}
                      {product.active ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td>
                    <div className="offers-actions">
                      <button
                        aria-label={'Editar oferta de ' + product.name}
                        onClick={() => {
                          setEditing(product);
                          setDiscount(product.discount);
                        }}
                      >
                        <Pencil size={17} />
                      </button>
                      <Link
                        to={'/productos/' + product.slug}
                        aria-label={'Ver oferta de ' + product.name}
                      >
                        <Eye size={18} />
                      </Link>
                      <button
                        className="danger"
                        aria-label={'Retirar oferta de ' + product.name}
                        onClick={() => setRemoving(product)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <div className="offers-empty">
            <Search size={24} />
            No encontramos ofertas con esos filtros.
          </div>
        )}
        <footer className="offers-footer">
          <span>
            {rows.length
              ? 'Mostrando ' +
                ((currentPage - 1) * pageSize + 1) +
                ' – ' +
                Math.min(currentPage * pageSize, rows.length) +
                ' de ' +
                rows.length +
                ' ofertas'
              : '0 ofertas'}
          </span>
          <div>
            <button
              aria-label="Página anterior"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft size={20} />
            </button>
            {Array.from({ length: maxPage }, (_, index) => (
              <button
                key={index}
                className={currentPage === index + 1 ? 'active' : ''}
                aria-label={'Página ' + (index + 1)}
                aria-current={currentPage === index + 1 ? 'page' : undefined}
                onClick={() => setPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              aria-label="Página siguiente"
              disabled={currentPage >= maxPage}
              onClick={() => setPage(currentPage + 1)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </footer>
      </div>

      {creating && (
        <Modal title="Nueva oferta" onClose={() => !busy && setCreating(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const product = available.find((item) => item.id === productId);
              if (product) void saveDiscount(product, discount);
            }}
          >
            <p className="offers-modal-help">
              Elige un producto y publica su descuento en la tienda.
            </p>
            <label>
              Producto
              <select
                required
                value={productId}
                onChange={(event) => setProductId(event.target.value)}
              >
                {available.map((product) => (
                  <option value={product.id} key={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Descuento
              <select
                value={discount}
                onChange={(event) => setDiscount(Number(event.target.value))}
              >
                {discountOptions
                  .filter((value) => value > 0)
                  .map((value) => (
                    <option value={value} key={value}>
                      {value}%
                    </option>
                  ))}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="btn secondary" onClick={() => setCreating(false)}>
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Publicando…' : 'Publicar oferta'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {editing && (
        <Modal title="Editar oferta" onClose={() => !busy && setEditing(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void saveDiscount(editing, discount);
            }}
          >
            <p className="offers-modal-help">{editing.name}</p>
            <label>
              Descuento
              <select
                value={discount}
                onChange={(event) => setDiscount(Number(event.target.value))}
              >
                {discountOptions
                  .filter((value) => value > 0)
                  .map((value) => (
                    <option value={value} key={value}>
                      {value}%
                    </option>
                  ))}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {removing && (
        <Modal title="Retirar oferta" onClose={() => !busy && setRemoving(null)}>
          <p className="offers-modal-help">
            Se quitará el descuento de <strong>{removing.name}</strong>. El producto permanecerá en
            el catálogo.
          </p>
          <div className="form-actions">
            <button className="btn secondary" onClick={() => setRemoving(null)}>
              Cancelar
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => void saveDiscount(removing, 0)}
            >
              {busy ? 'Retirando…' : 'Retirar oferta'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
