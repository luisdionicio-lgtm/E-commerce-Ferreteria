import { useState } from 'react';
import { ChartNoAxesCombined, CircleDollarSign, Receipt, ShoppingBag, XCircle } from 'lucide-react';
import { ControlHeader, ControlStats } from '../control/ControlUI';
import { BarChart, Bar, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { useResource, money, dateLabel } from '../../state/context';
import { DataTable, Loading, ErrorBox, ExportButton, Status } from '../../components/ui';
export default function Reports() {
  const { data: d, loading, error } = useResource('/admin/reports/sales');
  const {
    data: products,
    loading: productsLoading,
    error: productsError,
  } = useResource<any[]>('/admin/products');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  if (loading || productsLoading) return <Loading />;
  if (error || productsError) return <ErrorBox message={error || productsError} />;
  const sales = d.sales.filter(
    (s: any) =>
      (!from || s.createdAt.slice(0, 10) >= from) && (!to || s.createdAt.slice(0, 10) <= to),
  );
  const valid = sales.filter((s: any) => s.status === 'CONFIRMADA');
  const revenue = valid.reduce((n: number, s: any) => n + s.total, 0);
  const top = (products || [])
    .map((p) => ({
      ...p,
      units: d.items
        .filter((i: any) => i.productId === p.id && valid.some((s: any) => s.id === i.saleId))
        .reduce((n: number, i: any) => n + i.quantity, 0),
    }))
    .filter((p) => p.units > 0)
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);
  const byDay = Object.entries(
    valid.reduce(
      (o: any, s: any) => ({
        ...o,
        [s.createdAt.slice(0, 10)]: (o[s.createdAt.slice(0, 10)] || 0) + s.total / 100,
      }),
      {},
    ),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => ({ date, total }));
  return (
    <div className="control-view reports-view">
      <ControlHeader
        title="Reportes"
        subtitle="Conoce los resultados de tus ventas y toma decisiones con datos de tu negocio."
        Icon={ChartNoAxesCombined}
        message="Cada operación cuenta. Mira tus resultados."
        image="/images/admin-sales-warehouse.png"
      />
      <ControlStats
        items={[
          { label: 'Ventas confirmadas', value: valid.length, Icon: Receipt, tone: 'green' },
          { label: 'Ingresos del período', value: money(revenue), Icon: CircleDollarSign },
          {
            label: 'Ticket promedio',
            value: money(valid.length ? Math.round(revenue / valid.length) : 0),
            Icon: ShoppingBag,
            tone: 'amber',
          },
          {
            label: 'Ventas anuladas',
            value: sales.filter((s: any) => s.status === 'ANULADA').length,
            Icon: XCircle,
            tone: 'red',
          },
        ]}
      />
      <section className="control-panel report-filters" aria-label="Filtros del reporte">
        <div>
          <h3>Período de consulta</h3>
          <p>Filtra las ventas por fecha de registro.</p>
        </div>
        <label>
          Desde
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button
          className="btn secondary"
          onClick={() => {
            setFrom('');
            setTo('');
          }}
        >
          Limpiar
        </button>
        <ExportButton
          rows={sales.map((s: any) => ({
            codigo: s.id,
            fecha: s.createdAt,
            estado: s.status,
            pago: s.payment,
            total_soles: (s.total / 100).toFixed(2),
          }))}
          name="reporte-ventas"
        />
      </section>
      <div className="control-report-grid">
        <section className="control-panel">
          <div className="panel-heading">
            <div>
              <h3>Ingresos por fecha</h3>
              <p>Solo ventas confirmadas · S/</p>
            </div>
          </div>
          {byDay.length === 0 && (
            <p className="control-note">No hay ventas confirmadas para el período seleccionado.</p>
          )}
          <div
            className="chart"
            role="img"
            aria-label="Ingresos de ventas confirmadas por fecha. El detalle se encuentra en la tabla inferior."
          >
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byDay}>
                <CartesianGrid vertical={false} stroke="#eceee8" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: any) => 'S/ ' + Number(v).toFixed(2)} />
                <Bar
                  dataKey="total"
                  fill="#c89400"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="control-panel">
          <div className="panel-heading">
            <div>
              <h3>Los más vendidos</h3>
              <p>Unidades confirmadas en el período</p>
            </div>
          </div>
          <DataTable
            rows={top}
            columns={[
              {
                label: 'Producto',
                render: (p: any) => (
                  <div className="product-cell">
                    <img src={p.image} alt="" />
                    <strong>{p.name}</strong>
                  </div>
                ),
              },
              { label: 'Unidades', render: (p: any) => <strong>{p.units}</strong> },
            ]}
            emptyText="Aún no hay ventas en este período"
          />
        </section>
      </div>
      <section className="control-panel report-table">
        <div className="panel-heading">
          <h3>Detalle de ventas</h3>
        </div>
        <DataTable
          rows={[...sales].reverse()}
          columns={[
            {
              label: 'Código',
              render: (s: any) => <span className="mono">#{s.id.slice(0, 8).toUpperCase()}</span>,
            },
            { label: 'Fecha', render: (s: any) => dateLabel(s.createdAt) },
            { label: 'Medio de pago', render: (s: any) => s.payment },
            { label: 'Estado', render: (s: any) => <Status value={s.status} /> },
            { label: 'Total', render: (s: any) => <strong>{money(s.total)}</strong> },
          ]}
        />
      </section>
    </div>
  );
}
