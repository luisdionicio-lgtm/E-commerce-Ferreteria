import { useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  Eye,
  ListChecks,
  Pencil,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useResource, dateLabel } from '../../state/context';
import { send } from '../../services/api';
import {
  DataTable,
  ErrorBox,
  ExportButton,
  Loading,
  Modal,
  SearchInput,
  Status,
} from '../../components/ui';
import { Fields } from '../admin/Entities';
import { ControlHeader, ControlStats, ControlTabs } from './ControlUI';
type Renewal = {
  id: string;
  name: string;
  dueDate: string;
  responsible: string;
  status: string;
  notes: string;
};
const today = () => new Date().toLocaleDateString('en-CA');
const fresh = () => ({
  name: '',
  dueDate: today(),
  responsible: '',
  status: 'PENDIENTE',
  notes: '',
});
export default function AdminRenewals() {
  const { user, reload } = useApp();
  const { data, loading, error } = useResource<Renewal[]>('/admin/renewals');
  const [term, setTerm] = useState(''),
    [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<Renewal | null | undefined>(),
    [form, setForm] = useState(fresh),
    [detail, setDetail] = useState<Renewal | null>(null),
    [complete, setComplete] = useState<Renewal | null>(null),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const all = data || [],
    pending = all.filter((r) => r.status === 'PENDIENTE'),
    overdue = pending.filter((r) => r.dueDate < today());
  const rows = all
    .filter(
      (r) =>
        `${r.name} ${r.responsible} ${r.notes}`
          .toLocaleLowerCase('es-PE')
          .includes(term.toLocaleLowerCase('es-PE')) &&
        (filter === 'all' || filter === 'overdue'
          ? filter !== 'overdue' || (r.status === 'PENDIENTE' && r.dueDate < today())
          : r.status === filter),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const open = (row: Renewal | null = null) => {
    setEditing(row);
    setForm(
      row
        ? {
            name: row.name,
            dueDate: row.dueDate,
            responsible: row.responsible,
            status: row.status,
            notes: row.notes,
          }
        : fresh(),
    );
    setFormError('');
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      await send(
        '/admin/renewals' + (editing ? '/' + editing.id : ''),
        form,
        editing ? 'PATCH' : 'POST',
      );
      setEditing(undefined);
      reload();
      toast.success('Renovación guardada');
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="control-view renewals-view">
      <ControlHeader
        title="Renovaciones"
        subtitle="Organiza documentos, mantenimientos y próximas fechas de tu negocio."
        Icon={CalendarClock}
        message="Tus próximos compromisos, bajo control"
        image="/images/admin-expirations-warehouse.png"
      />
      <ControlStats
        items={[
          { label: 'Total de renovaciones', value: all.length, Icon: ListChecks },
          { label: 'Pendientes', value: pending.length, Icon: Clock, tone: 'amber' },
          { label: 'Vencidas', value: overdue.length, Icon: TriangleAlert, tone: 'red' },
          { label: 'Completadas', value: all.length - pending.length, Icon: Check, tone: 'green' },
        ]}
      />
      <section className="control-panel">
        <div className="control-toolbar">
          <ControlTabs
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `Todas (${all.length})` },
              { value: 'PENDIENTE', label: 'Pendientes' },
              { value: 'overdue', label: 'Vencidas' },
              { value: 'COMPLETADO', label: 'Completadas' },
            ]}
          />
          <div className="control-actions">
            <ExportButton rows={rows} name="renovaciones" />
            {user.role === 'ADMIN' && (
              <button className="btn primary" onClick={() => open()}>
                <Plus size={18} />
                Añadir renovación
              </button>
            )}
          </div>
        </div>
        <div className="control-filters">
          <SearchInput
            value={term}
            onChange={setTerm}
            placeholder="Buscar documento o responsable…"
          />
          <span>{rows.length} renovaciones</span>
        </div>
        <DataTable
          numberedPagination
          rows={rows}
          emptyText="No hay renovaciones para estos filtros"
          columns={[
            {
              label: 'Documento / mantenimiento',
              render: (r) => (
                <div className="control-name">
                  <span>
                    <CalendarClock size={20} />
                  </span>
                  <strong>{r.name}</strong>
                </div>
              ),
            },
            {
              label: 'Próxima fecha',
              render: (r) => (
                <span
                  className={
                    r.status === 'PENDIENTE' && r.dueDate < today() ? 'control-overdue' : ''
                  }
                >
                  {dateLabel(r.dueDate)}
                </span>
              ),
            },
            { label: 'Responsable', render: (r) => r.responsible },
            { label: 'Estado', render: (r) => <Status value={r.status} /> },
            {
              label: 'Acciones',
              render: (r) => (
                <div className="control-row-actions">
                  <button
                    className="icon-button"
                    aria-label={'Ver renovación ' + r.name}
                    onClick={() => setDetail(r)}
                  >
                    <Eye size={18} />
                  </button>
                  {user.role === 'ADMIN' && (
                    <>
                      <button
                        className="icon-button"
                        aria-label={'Editar ' + r.name}
                        onClick={() => open(r)}
                      >
                        <Pencil size={17} />
                      </button>
                      {r.status === 'PENDIENTE' && (
                        <button
                          className="icon-button"
                          aria-label={'Completar ' + r.name}
                          onClick={() => setComplete(r)}
                        >
                          <Check size={18} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
      </section>
      {editing !== undefined && (
        <Modal
          title={(editing ? 'Editar' : 'Añadir') + ' renovación'}
          onClose={() => setEditing(undefined)}
        >
          <form onSubmit={save}>
            <Fields
              fields={[
                { key: 'name', label: 'Documento o mantenimiento' },
                { key: 'dueDate', label: 'Próxima fecha', type: 'date' },
                { key: 'responsible', label: 'Responsable' },
                {
                  key: 'status',
                  label: 'Estado',
                  options: [
                    { value: 'PENDIENTE', label: 'Pendiente' },
                    { value: 'COMPLETADO', label: 'Completado' },
                  ],
                },
                { key: 'notes', label: 'Notas', type: 'textarea', required: false },
              ]}
              form={form}
              setForm={setForm}
            />
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="form-actions">
              <button type="button" className="btn secondary" onClick={() => setEditing(undefined)}>
                Cancelar
              </button>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar renovación'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal title="Detalle de renovación" onClose={() => setDetail(null)}>
          <dl className="control-details">
            <dt>Documento</dt>
            <dd>{detail.name}</dd>
            <dt>Próxima fecha</dt>
            <dd>{dateLabel(detail.dueDate)}</dd>
            <dt>Responsable</dt>
            <dd>{detail.responsible}</dd>
            <dt>Estado</dt>
            <dd>
              <Status value={detail.status} />
            </dd>
            <dt>Notas</dt>
            <dd>{detail.notes || 'Sin notas adicionales'}</dd>
          </dl>
        </Modal>
      )}
      {complete && (
        <Modal title="Completar renovación" onClose={() => setComplete(null)}>
          <p>¿Marcar «{complete.name}» como completada? Se conservará su historial.</p>
          <div className="form-actions">
            <button className="btn secondary" onClick={() => setComplete(null)}>
              Cancelar
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const { id, ...body } = complete;
                  await send('/admin/renewals/' + id, { ...body, status: 'COMPLETADO' }, 'PATCH');
                  setComplete(null);
                  reload();
                  toast.success('Renovación completada');
                } catch (e: any) {
                  toast.error(e.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Confirmar operación
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
