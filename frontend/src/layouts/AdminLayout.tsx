import UserAvatar from '../components/UserAvatar';
import BrandLogo from '../components/BrandLogo';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { NavLink, Link, useNavigate, Navigate } from '../state/navigation';
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  Users,
  Truck,
  CalendarClock,
  Clock,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  ArrowUpRight,
  PanelLeftClose,
  Menu,
  Tags,
  ShieldCheck,
  Search,
  Bell,
  X,
  WalletCards,
  BadgePercent,
  ChevronDown,
  House,
} from 'lucide-react';
import { useApp } from '../state/context';
import { Loading } from '../components/ui';
const groups = [
  {
    title: 'PRINCIPAL',
    items: [
      ['dashboard', 'Vista general', LayoutDashboard],
      ['productos', 'Productos', Package],
      ['ofertas', 'Ofertas', BadgePercent],
      ['categorias', 'Categorías', Tags],
      ['inventario', 'Inventario', Boxes],
    ],
  },
  {
    title: 'OPERACIONES',
    items: [
      ['compras', 'Compras', ShoppingCart],
      ['ventas', 'Ventas', Receipt],
      ['pedidos', 'Pedidos web', ShoppingBag],
      ['pagos', 'Pagos de pedidos', WalletCards],
      ['proveedores', 'Proveedores', Truck],
      ['clientes', 'Clientes', Users],
    ],
  },
  {
    title: 'CONTROL',
    items: [
      ['vencimientos', 'Vencimientos', CalendarClock],
      ['renovaciones', 'Renovaciones', Clock],
      ['reportes', 'Reportes', ChartNoAxesCombined],
      ['usuarios', 'Usuarios', ShieldCheck],
      ['configuracion', 'Configuración', Settings],
    ],
  },
];
const expandedMenu = { catalog: true, sales: true };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, ready, signOut } = useApp();
  const [open, setOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(expandedMenu.catalog);
  const [salesOpen, setSalesOpen] = useState(expandedMenu.sales);
  const navigate = useNavigate();
  const pathname = useRouter().pathname;
  const isOverview = pathname === '/admin/dashboard';
  const isNewShell = pathname.startsWith('/admin');
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 6);
  const periodLabel =
    periodStart.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }) +
    ' – ' +
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/ingresar" replace />;
  if (!['ADMIN', 'EMPLOYEE'].includes(user.role)) return <Navigate to="/mi-cuenta" replace />;
  return (
    <div
      className={
        'admin-shell ' +
        (isNewShell ? 'overview-shell' : '') +
        (pathname === '/admin/productos' ? ' products-shell' : '') +
        (pathname === '/admin/ofertas' ? ' offers-shell' : '') +
        (pathname === '/admin/inventario' ? ' inventory-shell' : '') +
        (pathname === '/admin/compras' ? ' purchases-shell' : '') +
        (pathname === '/admin/ventas' ? ' sales-shell' : '') +
        (pathname === '/admin/pedidos' ? ' orders-shell' : '') +
        (pathname === '/admin/pagos' ? ' payments-shell' : '') +
        (pathname === '/admin/clientes' ? ' clients-shell' : '') +
        (pathname === '/admin/proveedores' ? ' suppliers-shell' : '') +
        (pathname === '/admin/vencimientos' ? ' expirations-shell' : '') +
        (pathname === '/admin/categorias' ? ' categories-shell' : '') +
        ([
          '/admin/renovaciones',
          '/admin/reportes',
          '/admin/usuarios',
          '/admin/configuracion',
        ].includes(pathname)
          ? ' control-shell'
          : '')
      }
    >
      {open && (
        <button className="sidebar-scrim" aria-label="Cerrar menú" onClick={() => setOpen(false)} />
      )}
      <aside className={'sidebar ' + (open ? 'open' : '')}>
        <Link className="brand light" to="/admin/dashboard">
          <BrandLogo />
          <small>{isNewShell ? 'Administración' : 'GESTIÓN'}</small>
        </Link>
        <button
          className="mobile-close icon-button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
        >
          <X />
        </button>
        {!isNewShell && (
          <div className="workspace-chip">
            <span className="workspace-avatar">FM</span>
            <div>
              <strong>FerreMax · Lima</strong>
              <small>Espacio de trabajo</small>
            </div>
            <PanelLeftClose size={15} />
          </div>
        )}
        <nav id="admin-navigation" aria-label="Navegación del panel">
          {isNewShell ? (
            <>
              <NavLink to="/admin/dashboard" onClick={() => setOpen(false)}>
                <House size={20} />
                <span>Vista general</span>
              </NavLink>
              <div className="overview-nav-section">
                <button
                  type="button"
                  className="overview-nav-heading"
                  aria-expanded={catalogOpen}
                  aria-controls="catalog-nav-items"
                  onClick={() => {
                    expandedMenu.catalog = !catalogOpen;
                    setCatalogOpen(expandedMenu.catalog);
                  }}
                >
                  <Package size={19} />
                  Catálogo
                  <ChevronDown size={17} />
                </button>
                <div id="catalog-nav-items" className="overview-nav-items" hidden={!catalogOpen}>
                  <NavLink to="/admin/productos" onClick={() => setOpen(false)}>
                    <Package size={18} />
                    Productos
                  </NavLink>
                  <NavLink to="/admin/categorias" onClick={() => setOpen(false)}>
                    <Tags size={18} />
                    Categorías
                  </NavLink>
                  {user.role === 'ADMIN' && (
                    <NavLink to="/admin/ofertas" onClick={() => setOpen(false)}>
                      <BadgePercent size={18} />
                      Ofertas
                    </NavLink>
                  )}
                  <NavLink to="/admin/inventario" onClick={() => setOpen(false)}>
                    <Boxes size={18} />
                    Inventario
                  </NavLink>
                </div>
              </div>
              <NavLink to="/admin/compras" onClick={() => setOpen(false)}>
                <ShoppingCart size={19} />
                <span>Compras</span>
              </NavLink>
              <div className="overview-nav-section">
                <button
                  type="button"
                  className="overview-nav-heading"
                  aria-expanded={salesOpen}
                  aria-controls="sales-nav-items"
                  onClick={() => {
                    expandedMenu.sales = !salesOpen;
                    setSalesOpen(expandedMenu.sales);
                  }}
                >
                  <ShoppingCart size={19} />
                  Ventas
                  <ChevronDown size={17} />
                </button>
                <div id="sales-nav-items" className="overview-nav-items" hidden={!salesOpen}>
                  <NavLink to="/admin/pedidos" onClick={() => setOpen(false)}>
                    <ShoppingBag size={18} />
                    Pedidos web
                  </NavLink>
                  <NavLink to="/admin/ventas" onClick={() => setOpen(false)}>
                    <Receipt size={18} />
                    Ventas
                  </NavLink>
                  {(user.role === 'ADMIN' || user.role === 'EMPLOYEE') && (
                    <NavLink to="/admin/pagos" onClick={() => setOpen(false)}>
                      <WalletCards size={18} />
                      Pagos de pedidos
                    </NavLink>
                  )}
                </div>
              </div>
              <NavLink to="/admin/clientes" onClick={() => setOpen(false)}>
                <Users size={19} />
                Clientes
              </NavLink>
              <NavLink to="/admin/proveedores" onClick={() => setOpen(false)}>
                <Truck size={19} />
                Proveedores
              </NavLink>
              <NavLink to="/admin/vencimientos" onClick={() => setOpen(false)}>
                <CalendarClock size={19} />
                Vencimientos
              </NavLink>
              <NavLink to="/admin/renovaciones" onClick={() => setOpen(false)}>
                <Clock size={19} />
                Renovaciones
              </NavLink>
              <NavLink to="/admin/reportes" onClick={() => setOpen(false)}>
                <ChartNoAxesCombined size={19} />
                Reportes
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin/usuarios" onClick={() => setOpen(false)}>
                  <ShieldCheck size={19} />
                  Usuarios
                </NavLink>
              )}
              {user.role === 'ADMIN' && (
                <NavLink to="/admin/configuracion" onClick={() => setOpen(false)}>
                  <Settings size={19} />
                  Configuración
                </NavLink>
              )}
            </>
          ) : (
            groups.map((g) => (
              <div className="nav-group" key={g.title}>
                <p>{g.title}</p>
                {g.items
                  .filter(
                    ([key]) =>
                      user.role === 'ADMIN' ||
                      !['usuarios', 'configuracion', 'pagos', 'ofertas'].includes(key as string),
                  )
                  .map(([key, label, Icon]: any) => (
                    <NavLink key={key} to={'/admin/' + key} onClick={() => setOpen(false)}>
                      <Icon size={18} />
                      <span>{label}</span>
                      {key === 'dashboard' && <span className="nav-dot" />}
                    </NavLink>
                  ))}
              </div>
            ))
          )}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/" className="store-link" onClick={() => setOpen(false)}>
            Ver tienda online
            <ArrowUpRight size={17} />
          </Link>
          <div className="sidebar-user">
            <UserAvatar user={user} />
            <div>
              <strong>{user.name}</strong>
              <small>{user.role === 'ADMIN' ? 'Administrador' : 'Empleado'}</small>
            </div>
            <button
              className="icon-button"
              aria-label="Cerrar sesión"
              onClick={async () => {
                await signOut();
                navigate('/ingresar');
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <div className="top-left">
            <button
              className="icon-button menu-toggle"
              aria-label="Abrir menú"
              aria-expanded={open}
              aria-controls="admin-navigation"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </button>
            {isOverview ? (
              <span className="overview-heading">
                <strong>Administración</strong>
                <small>Panel de control del negocio</small>
              </span>
            ) : (
              <span className="breadcrumb">
                FerreMax <span>/</span>{' '}
                <strong>{user.role === 'ADMIN' ? 'Administración' : 'Operaciones'}</strong>
              </span>
            )}
          </div>
          <div className="top-right">
            {!isNewShell && (
              <Link to="/admin/productos" className="top-search">
                <Search size={16} />
                <span>Buscar productos</span>
              </Link>
            )}
            {!isNewShell && (
              <span className="online">
                <i />
                Sistema activo
              </span>
            )}
            {isNewShell && (
              <span className="overview-date">
                <CalendarClock size={19} />
                {periodLabel}
                <ChevronDown size={17} />
              </span>
            )}
            <Link to="/admin/vencimientos" className="icon-button" aria-label="Ver alertas">
              <Bell size={19} />
            </Link>
            <Link to="/mi-cuenta" aria-label="Ver mi perfil">
              <UserAvatar user={user} />
            </Link>
          </div>
        </header>
        <main className="admin-content">{children}</main>
        <footer className="admin-footer">
          FerreMax · Cada producto, bajo control.<span>Moneda: PEN · Gestión de ferretería</span>
        </footer>
      </div>
    </div>
  );
}
