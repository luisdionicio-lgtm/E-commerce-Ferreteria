import { useState } from 'react';
import {
  Check,
  Clock3,
  Coins,
  CreditCard,
  Eye,
  List,
  ReceiptText,
  RotateCcw,
  SlidersHorizontal,
  WalletCards,
  XCircle,
  CalendarDays,
} from 'lucide-react';
import { useApp, useResource, money } from '../../state/context';
import {
  DataTable,
  ErrorBox,
  ExportButton,
  Loading,
  Modal,
  SearchInput,
} from '../../components/ui';
import { send } from '../../services/api';
import { Link } from '../../state/navigation';
import { toast } from 'sonner';
import { orderCode, paymentLabels, type Payment } from './types';

type ReviewPayment = Payment & {
  orderId: string;
  customerName: string;
  orderStatus: string;
  reviewedBy?: string | null;
};
type Action = { payment: ReviewPayment; decision: 'approve' | 'reject' | 'refund' };
export default function AdminPayments() {
  const { data, loading, error } = useResource<ReviewPayment[]>('/admin/payments');
  const { data: ordersData } = useResource<{ records: { id: string }[] }>('/admin/orders');
  const { reload, user } = useApp();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [advanced, setAdvanced] = useState(false);
  const [detail, setDetail] = useState<ReviewPayment | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState('');
  const [reference, setReference] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const payments = data || [];
  const pending = (status: string) => ['CREADO', 'EN_REVISION'].includes(status);
  const refund = (status: string) => ['REEMBOLSO_PENDIENTE', 'REEMBOLSADO'].includes(status);
  const counts = {
    pending: payments.filter((row) => pending(row.status)).length,
    confirmed: payments.filter((row) => row.status === 'APROBADO').length,
    refunds: payments.filter((row) => refund(row.status)).length,
  };
  const rows = payments.filter((row) => {
    const inTab =
      tab === 'all' ||
      (tab === 'pending' && pending(row.status)) ||
      (tab === 'confirmed' && row.status === 'APROBADO') ||
      (tab === 'refunds' && refund(row.status));
    const search =
      `${row.customerName} ${row.orderId} ${orderCode(row.orderId)} ${row.id} ${row.reference || ''}`.toLocaleLowerCase(
        'es-PE',
      );
    return (
      inTab &&
      (filter === 'all' || row.status === filter) &&
      (modeFilter === 'all' || row.mode === modeFilter) &&
      search.includes(term.toLocaleLowerCase('es-PE'))
    );
  });
  const open = (payment: ReviewPayment, decision: Action['decision']) => {
    setAction({ payment, decision });
    setNote(payment.mode === 'demo' ? 'Revisión de demostración. No se transfirió dinero.' : '');
    setReference('');
    setChecked(false);
    setFormError('');
  };
  return (
    <>
      <div className="orders-view payments-view">
        <header className="orders-hero payments-hero">
          <div className="orders-hero-title payments-hero-title">
            <span>ADMINISTRACIÓN</span>
            <h1>Pagos de pedidos</h1>
            <p>Revisa operaciones, confirma abonos y resuelve devoluciones.</p>
          </div>
          <div className="orders-banner payments-banner">
            <span className="orders-banner-icon payments-banner-icon">
              <CreditCard size={39} />
            </span>
            <strong>
              Controla y confirma
              <br />
              <em>los pagos de tus pedidos</em>
            </strong>
          </div>
        </header>
        <div className="orders-stats payments-stats">
          {[
            [
              'Total de pedidos',
              ordersData?.records.length ?? new Set(payments.map((row) => row.orderId)).size,
              WalletCards,
            ],
            ['Pagos confirmados', counts.confirmed, Coins],
            ['Pagos pendientes', counts.pending, Clock3],
            ['Devoluciones', counts.refunds, RotateCcw],
          ].map(([label, value, Icon]: any, index) => (
            <article className={'orders-stat payments-stat payments-stat-' + index} key={label}>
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
        <div className="admin-payment-intro payments-notice">
          <ReceiptText size={23} />
          <div>
            <strong>Una operación reportada todavía no es un pago aprobado.</strong>
            <p>
              En modo manual, comprueba titular, importe y operación en la cuenta del negocio. Los
              registros demo no representan dinero real.
            </p>
          </div>
        </div>
        <section className="orders-panel payments-panel">
          <div className="orders-panel-top payments-panel-top">
            <div className="orders-tabs payments-tabs">
              {[
                ['all', `Todos (${payments.length})`, List],
                ['pending', `Pendientes (${counts.pending})`, Clock3],
                ['confirmed', `Confirmados (${counts.confirmed})`, Check],
                ['refunds', `Devoluciones (${counts.refunds})`, RotateCcw],
              ].map(([value, label, Icon]: any) => (
                <button
                  key={value}
                  className={tab === value ? 'active' : ''}
                  onClick={() => setTab(value)}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </div>
            <div className="orders-panel-actions">
              <ExportButton rows={rows} name="pagos-de-pedidos" />
            </div>
          </div>
          <div className="orders-filters payments-filters">
            <SearchInput
              value={term}
              onChange={setTerm}
              placeholder="Buscar pedido, cliente u operación…"
            />
            <label>
              Estado del pago:{' '}
              <select
                aria-label="Filtrar pagos por estado"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">Todos los estados</option>
                {Object.entries(paymentLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="payments-advanced-button"
              aria-label="Más filtros"
              aria-expanded={advanced}
              onClick={() => setAdvanced(!advanced)}
            >
              <SlidersHorizontal size={19} />
            </button>
          </div>
          {advanced && (
            <div className="payments-advanced">
              <label>
                Modo:{' '}
                <select
                  aria-label="Filtrar pagos por modo"
                  value={modeFilter}
                  onChange={(event) => setModeFilter(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="manual">Manual</option>
                  <option value="demo">Demostración</option>
                </select>
              </label>
            </div>
          )}
          <DataTable
            key={[tab, filter, modeFilter, term].join('|')}
            rows={rows}
            pageSize={5}
            numberedPagination
            emptyText="Los pagos iniciados desde la tienda aparecerán aquí"
            columns={[
              {
                label: 'Pedido / cliente',
                render: (row: ReviewPayment) => (
                  <div className="payment-order-cell">
                    <strong>{orderCode(row.orderId)}</strong>
                    <small>{row.customerName || 'Cliente'}</small>
                  </div>
                ),
              },
              {
                label: 'Medio',
                render: (row: ReviewPayment) => (
                  <div className="payment-method-cell">
                    <span>
                      <CreditCard size={19} />
                    </span>
                    <div>
                      <strong>{row.method === 'YAPE' ? 'Yape' : row.method}</strong>
                      <small>{row.mode === 'demo' ? 'Demostración' : 'Manual'}</small>
                    </div>
                  </div>
                ),
              },
              {
                label: 'Operación',
                render: (row: ReviewPayment) => (
                  <div className="payment-reference-cell">
                    <strong>{row.reference || 'Aún no reportada'}</strong>
                    <small>Pago de pedido</small>
                  </div>
                ),
              },
              {
                label: 'Importe',
                render: (row: ReviewPayment) => (
                  <strong className="payment-amount">{money(row.amount)}</strong>
                ),
              },
              {
                label: 'Estado',
                render: (row: ReviewPayment) => (
                  <span
                    className={
                      'payment-state ' +
                      (row.status === 'APROBADO'
                        ? 'positive'
                        : refund(row.status)
                          ? 'refund'
                          : row.status === 'RECHAZADO' || row.status === 'CANCELADO'
                            ? 'negative'
                            : 'waiting')
                    }
                  >
                    {row.status === 'APROBADO' ? <Check size={16} /> : <Clock3 size={16} />}
                    {paymentLabels[row.status]}
                  </span>
                ),
              },
              {
                label: 'Revisión',
                render: (row: ReviewPayment) => (
                  <span className="payment-review-date">
                    <CalendarDays size={17} />
                    {row.reviewedBy
                      ? new Date(row.updatedAt).toLocaleString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Sin revisión'}
                  </span>
                ),
              },
              {
                label: 'Acciones',
                render: (row: ReviewPayment) => (
                  <div className="payment-actions">
                    <button
                      className="view"
                      aria-label={'Ver pago ' + orderCode(row.orderId)}
                      onClick={() => setDetail(row)}
                    >
                      <Eye size={18} />
                    </button>
                    {row.status === 'EN_REVISION' &&
                      (user?.role === 'ADMIN' || row.mode === 'demo') && (
                        <>
                          <button
                            className="approve"
                            aria-label={'Aprobar pago ' + orderCode(row.orderId)}
                            onClick={() => open(row, 'approve')}
                          >
                            <Check size={18} />
                          </button>
                          <button
                            className="reject"
                            aria-label={'Rechazar pago ' + orderCode(row.orderId)}
                            onClick={() => open(row, 'reject')}
                          >
                            <XCircle size={18} />
                          </button>
                        </>
                      )}
                    {row.status === 'REEMBOLSO_PENDIENTE' && user?.role === 'ADMIN' && (
                      <button
                        className="refund"
                        aria-label={'Registrar devolución ' + orderCode(row.orderId)}
                        onClick={() => open(row, 'refund')}
                      >
                        <RotateCcw size={18} />
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </section>
      </div>
      <p className="orders-privacy payments-privacy">
        La preparación y entrega se actualizan desde <Link to="/admin/pedidos">Pedidos web</Link>.
      </p>
      {detail && (
        <Modal title={'Pago de ' + orderCode(detail.orderId)} onClose={() => setDetail(null)}>
          <div className="payment-detail-list">
            <div>
              <span>Cliente</span>
              <strong>{detail.customerName || 'Cliente'}</strong>
            </div>
            <div>
              <span>Importe</span>
              <strong>{money(detail.amount)}</strong>
            </div>
            <div>
              <span>Medio</span>
              <strong>
                {detail.method === 'YAPE' ? 'Yape' : detail.method} ·{' '}
                {detail.mode === 'demo' ? 'Demostración' : 'Manual'}
              </strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{paymentLabels[detail.status]}</strong>
            </div>
            <div>
              <span>Operación reportada</span>
              <strong>{detail.reference || 'Aún no reportada'}</strong>
            </div>
            {detail.refundReference && (
              <div>
                <span>Referencia de devolución</span>
                <strong>{detail.refundReference}</strong>
              </div>
            )}
            {detail.reviewNote && (
              <div>
                <span>Nota de revisión</span>
                <strong>{detail.reviewNote}</strong>
              </div>
            )}
          </div>
        </Modal>
      )}
      {action && (
        <Modal
          title={
            action.decision === 'refund'
              ? 'Registrar devolución'
              : action.decision === 'reject'
                ? 'Rechazar operación'
                : 'Verificar pago del pedido'
          }
          onClose={() => !busy && setAction(null)}
        >
          <form
            className="payment-review-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setFormError('');
              try {
                await send(
                  `/admin/payments/${action.payment.id}/${action.decision === 'refund' ? 'refund' : 'review'}`,
                  action.decision === 'refund'
                    ? reference
                      ? { reference }
                      : {}
                    : { decision: action.decision, note },
                );
                setAction(null);
                reload();
                toast.success('Revisión registrada');
              } catch (reason) {
                setFormError(reason instanceof Error ? reason.message : 'No se pudo registrar');
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="payment-review-summary">
              <strong>{orderCode(action.payment.orderId)}</strong>
              <span>{action.payment.customerName}</span>
              <strong>{money(action.payment.amount)}</strong>
              <span>{action.payment.reference || 'Sin referencia reportada'}</span>
            </div>
            {action.payment.mode === 'demo' ? (
              <p className="payment-demo-notice">
                Esta es una operación de demostración. No hay cobro ni devolución bancaria.
              </p>
            ) : (
              <p className="form-note">
                Verifica la operación real fuera del sistema antes de confirmar. Esta acción no
                contacta a Yape ni mueve fondos.
              </p>
            )}
            {action.decision === 'refund' ? (
              action.payment.mode === 'manual' && (
                <label>
                  Referencia de la devolución realizada
                  <input
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    minLength={6}
                    maxLength={50}
                    required
                  />
                </label>
              )
            ) : (
              <label>
                Nota de revisión
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  required
                  minLength={5}
                  maxLength={500}
                  rows={3}
                />
              </label>
            )}
            <label className="checkbox payment-review-check">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
                required
              />
              {action.payment.mode === 'demo'
                ? 'Entiendo que se trata de una demostración sin dinero real.'
                : action.decision === 'refund'
                  ? 'He realizado y verificado la devolución fuera del sistema.'
                  : action.decision === 'reject'
                    ? 'He revisado la operación y el motivo del rechazo.'
                    : 'He verificado el abono y el importe en la cuenta del negocio.'}
            </label>
            {formError && (
              <p role="alert" className="field-error">
                {formError}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => setAction(null)}
              >
                Volver
              </button>
              <button className="btn primary" disabled={busy || !checked}>
                {busy
                  ? 'Guardando…'
                  : action.decision === 'refund'
                    ? 'Registrar devolución'
                    : action.decision === 'reject'
                      ? 'Rechazar operación'
                      : 'Aprobar pago'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
