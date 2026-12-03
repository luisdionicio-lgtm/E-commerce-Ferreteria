import { Link } from '../../state/navigation';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  Box,
  CalendarDays,
  ClipboardList,
  Layers3,
  Package,
  Plus,
  ShoppingCart,
  Tag,
  Trophy,
  Truck,
  Zap,
} from 'lucide-react';
import { useApp, useResource, money } from '../../state/context';
import { Loading, ErrorBox } from '../../components/ui';

function ChangeBadge({ current, previous }: { current: number; previous: number }) {
  if (!previous) return null;
  const change = Math.round(((current - previous) / previous) * 100);
  return (
    <span className={'overview-change ' + (change < 0 ? 'down' : '')}>
      {change >= 0 ? '↑ +' : '↓ '}
      {Math.abs(change)}%
    </span>
  );
}

export default function Dashboard() {
  const { user } = useApp();
  const { data: d, loading, error } = useResource('/admin/dashboard');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const stats = [
    {
      title: 'Ventas confirmadas',
      value: money(d.last7Revenue),
      icon: ShoppingCart,
      note: 'Últimos 7 días',
      trend: true,
    },
    { title: 'Productos activos', value: d.productCount, icon: Box },
    { title: 'Valor de inventario', value: money(d.inventoryValue), icon: Layers3 },
    { title: 'Pedidos pendientes', value: d.pendingOrders, icon: Truck },
  ];
  const period = new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const start = new Date();
  start.setDate(start.getDate() - 6);
  return (
    <div className="overview">
      <section className="overview-banner" aria-label="Bienvenida">
        <div className="overview-banner-copy">
          <span>TU NEGOCIO, EN BUENAS MANOS</span>
          <h2>Bienvenido, {user.name.split(' ')[0]}.</h2>
          <p>
            Gestiona tus productos, ventas, inventario y más
            <br />
            desde un solo lugar.
          </p>
          <i />
        </div>
      </section>
      <section className="overview-stats" aria-label="Indicadores del negocio">
        {stats.map(({ title, value, icon: Icon, note, trend }, i) => (
          <article className={'overview-stat overview-stat-' + i} key={title}>
            <span className="overview-stat-icon">
              <Icon size={27} strokeWidth={2} />
            </span>
            <div className="overview-stat-main">
              <span>{title}</span>
              <strong>{value}</strong>
              {note && <small>{note}</small>}
            </div>
            {trend && <ChangeBadge current={d.last7Revenue} previous={d.previous7Revenue} />}
          </article>
        ))}
      </section>
      <section className="overview-main-grid">
        <article className="overview-card overview-sales">
          <div className="overview-card-title">
            <div>
              <BarChart3 size={27} fill="#ffcc00" color="#ffcc00" />
              <h3>Ventas de los últimos 7 días</h3>
            </div>
            <div className="overview-sales-total">
              <strong>{money(d.last7Revenue)}</strong>
              <ChangeBadge current={d.last7Revenue} previous={d.previous7Revenue} />
            </div>
          </div>
          <div className="overview-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.days} margin={{ left: 0, right: 15, top: 14, bottom: 0 }}>
                <defs>
                  <linearGradient id="overview-sales-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffd000" stopOpacity=".38" />
                    <stop offset="100%" stopColor="#ffd000" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e8e8e8" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: '#dedede' }}
                  tick={{ fill: '#262626', fontSize: 13 }}
                  dy={10}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  domain={[0, (dataMax: number) => Math.max(3000, dataMax)]}
                  tickFormatter={(value) => 'S/ ' + value.toLocaleString('es-PE')}
                  tick={{ fill: '#303030', fontSize: 12 }}
                  width={69}
                />
                <Tooltip formatter={(value) => [money(Number(value) * 100), 'Ventas']} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#ffc400"
                  strokeWidth={3}
                  dot={{ fill: '#ffc400', stroke: '#fff', strokeWidth: 2, r: 6 }}
                  activeDot={{ r: 7 }}
                  fill="url(#overview-sales-fill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="overview-card overview-products">
          <div className="overview-card-title">
            <div>
              <Trophy size={27} fill="#ffcc00" color="#ffcc00" />
              <h3>Productos más vendidos</h3>
            </div>
            <Link to="/admin/reportes">
              Ver reporte <ArrowRight size={19} />
            </Link>
          </div>
          <div className="overview-product-list">
            {d.topProducts.length ? (
              d.topProducts.map((product: any) => (
                <div key={product.id} className="overview-product-row">
                  <img src={product.image || '/images/cement.svg'} alt="" />
                  <strong>{product.name}</strong>
                  <span>{product.units} uds.</span>
                </div>
              ))
            ) : (
              <p className="overview-empty">Aún no hay productos vendidos.</p>
            )}
          </div>
        </article>
      </section>
      <section className="overview-actions" aria-label="Acciones rápidas">
        <h3>
          <Zap size={27} fill="#ffc900" color="#ffc900" />
          Acciones rápidas
        </h3>
        <Link className="overview-action-primary" to="/admin/ventas">
          <Plus size={26} />
          Nueva venta
        </Link>
        <Link to="/admin/productos">
          <Package size={24} />
          Registrar producto
        </Link>
        <Link to="/admin/ofertas">
          <Tag size={24} />
          Crear oferta
        </Link>
        <Link to="/admin/compras">
          <ClipboardList size={24} />
          Reponer inventario
        </Link>
        <Link to="/admin/reportes">
          <BarChart3 size={24} />
          Ver reportes
        </Link>
      </section>
      <span className="overview-period" aria-label="Periodo del gráfico">
        <CalendarDays size={14} />
        {period.format(start)} – {period.format(new Date())}
      </span>
    </div>
  );
}
