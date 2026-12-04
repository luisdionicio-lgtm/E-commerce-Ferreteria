import { useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, ShieldCheck, UserCheck, UserRound, Users, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useResource } from '../../state/context';
import { api, send } from '../../services/api';
import {
  DataTable,
  ErrorBox,
  ExportButton,
  Loading,
  Modal,
  SearchInput,
  Status,
} from '../../components/ui';
import UserAvatar from '../../components/UserAvatar';
import { Fields } from '../admin/Entities';
import { ControlHeader, ControlStats, ControlTabs } from './ControlUI';
type Account = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  avatarUrl?: string | null;
};
const roles: Record<string, string> = {
  ADMIN: 'Administrador',
  EMPLOYEE: 'Empleado',
  CUSTOMER: 'Cliente',
};
const defaults = { name: '', email: '', role: 'CUSTOMER', password: '', active: true };
export default function AdminUsers() {
  const { user, reload } = useApp();
  const { data, loading, error } = useResource<Account[]>('/admin/users');
  const [term, setTerm] = useState(''),
    [filter, setFilter] = useState('all'),
    [role, setRole] = useState('all'),
    [editing, setEditing] = useState<Account | null | undefined>(),
    [form, setForm] = useState(defaults),
    [detail, setDetail] = useState<Account | null>(null),
    [confirm, setConfirm] = useState<Account | null>(null),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const all = data || [],
    active = all.filter((r) => r.active),
    rows = all.filter(
      (r) =>
        `${r.name} ${r.email}`
          .toLocaleLowerCase('es-PE')
          .includes(term.toLocaleLowerCase('es-PE')) &&
        (filter === 'all' || r.active === (filter === 'active')) &&
        (role === 'all' || r.role === role),
    );
  const open = (row: Account | null = null) => {
    setEditing(row);
    setForm(
      row
        ? { name: row.name, email: row.email, role: row.role, active: row.active, password: '' }
        : { ...defaults },
    );
    setFormError('');
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const { password, ...body } = form;
      await send(
        '/admin/users' + (editing ? '/' + editing.id : ''),
        { ...body, ...(password ? { password } : {}) },
        editing ? 'PATCH' : 'POST',
      );
      setEditing(undefined);
      reload();
      toast.success('Usuario guardado');
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="control-view users-view">
      <ControlHeader
        title="Usuarios"
        subtitle="Gestiona las cuentas y concede únicamente el acceso que cada persona necesita."
        Icon={ShieldCheck}
        message="Un equipo seguro empieza con el acceso correcto"
        image="/images/admin-customers-warehouse.png"
      />
      <ControlStats
        items={[
          { label: 'Total de usuarios', value: all.length, Icon: Users },
          { label: 'Accesos activos', value: active.length, Icon: UserCheck, tone: 'green' },
          {
            label: 'Administradores activos',
            value: active.filter((r) => r.role === 'ADMIN').length,
            Icon: ShieldCheck,
            tone: 'amber',
          },
          {
            label: 'Clientes',
            value: all.filter((r) => r.role === 'CUSTOMER').length,
            Icon: UserRound,
          },
        ]}
      />
      <section className="control-panel">
        <div className="control-toolbar">
          <ControlTabs
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `Todos (${all.length})` },
              { value: 'active', label: 'Activos' },
              { value: 'inactive', label: 'Inactivos' },
            ]}
          />
          <div className="control-actions">
            <ExportButton
              rows={rows.map(({ name, email, role, active }) => ({
                nombre: name,
                correo: email,
                rol: roles[role],
                activo: active,
              }))}
              name="usuarios"
            />
            <button className="btn primary" onClick={() => open()}>
              <Plus size={18} />
              Añadir usuario
            </button>
          </div>
        </div>
        <div className="control-filters">
          <SearchInput value={term} onChange={setTerm} placeholder="Buscar nombre o correo…" />
          <label className="control-select">
            Rol
            <select
              aria-label="Filtrar por rol"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="all">Todos los roles</option>
              {Object.entries(roles).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DataTable
          rows={rows}
          numberedPagination
          emptyText="No hay usuarios para estos filtros"
          columns={[
            {
              label: 'Usuario',
              render: (r) => (
                <div className="control-name">
                  <UserAvatar user={r} />
                  <div>
                    <strong>
                      {r.name}
                      {r.id === user.id ? ' (Tú)' : ''}
                    </strong>
                    <small>{r.email}</small>
                  </div>
                </div>
              ),
            },
            {
              label: 'Rol',
              render: (r) => (
                <span className={'control-role ' + r.role.toLowerCase()}>
                  {roles[r.role] || r.role}
                </span>
              ),
            },
            { label: 'Estado', render: (r) => <Status value={r.active ? 'ACTIVO' : 'INACTIVO'} /> },
            {
              label: 'Acciones',
              render: (r) => (
                <div className="control-row-actions">
                  <button
                    className="icon-button"
                    aria-label={'Ver usuario ' + r.name}
                    onClick={() => setDetail(r)}
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={'Editar ' + r.name}
                    onClick={() => open(r)}
                  >
                    <Pencil size={17} />
                  </button>
                  {r.active && r.id !== user.id && (
                    <button
                      className="icon-button danger"
                      aria-label={'Desactivar ' + r.name}
                      onClick={() => setConfirm(r)}
                    >
                      <UserX size={18} />
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </section>
      <p className="control-note">
        <ShieldCheck size={19} />
        Las cuentas nuevas de Google y GitHub ingresan como clientes. Los permisos se validan en el
        servidor y los correos OAuth autorizados conservan su rol configurado al volver a ingresar.
      </p>
      {editing !== undefined && (
        <Modal
          title={(editing ? 'Editar' : 'Añadir') + ' usuario'}
          onClose={() => setEditing(undefined)}
        >
          <form onSubmit={save}>
            <Fields
              editing={Boolean(editing)}
              fields={[
                { key: 'name', label: 'Nombre completo' },
                { key: 'email', label: 'Correo electrónico', type: 'email' },
                {
                  key: 'role',
                  label: 'Rol',
                  options: Object.entries(roles).map(([value, label]) => ({ value, label })),
                },
                {
                  key: 'password',
                  label: editing
                    ? 'Nueva contraseña (opcional)'
                    : 'Contraseña (mínimo 10 caracteres)',
                  type: 'password',
                },
                { key: 'active', label: 'Acceso activo', type: 'checkbox' },
              ]}
              form={form}
              setForm={setForm}
            />
            <p className="control-note">
              La contraseña corresponde a una cuenta local de FerreMax. No ingreses la contraseña de
              Google o GitHub.
            </p>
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
                {busy ? 'Guardando…' : 'Guardar usuario'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal title="Detalle de usuario" onClose={() => setDetail(null)}>
          <dl className="control-details">
            <dt>Nombre</dt>
            <dd>{detail.name}</dd>
            <dt>Correo</dt>
            <dd>{detail.email}</dd>
            <dt>Rol</dt>
            <dd>{roles[detail.role]}</dd>
            <dt>Estado</dt>
            <dd>
              <Status value={detail.active ? 'ACTIVO' : 'INACTIVO'} />
            </dd>
          </dl>
        </Modal>
      )}
      {confirm && (
        <Modal title="Desactivar usuario" onClose={() => setConfirm(null)}>
          <p>Se bloqueará el acceso de {confirm.name} y se conservará su historial.</p>
          <div className="form-actions">
            <button className="btn secondary" onClick={() => setConfirm(null)}>
              Cancelar
            </button>
            <button
              className="btn danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api('/admin/users/' + confirm.id, { method: 'DELETE' });
                  setConfirm(null);
                  reload();
                  toast.success('Usuario desactivado');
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
