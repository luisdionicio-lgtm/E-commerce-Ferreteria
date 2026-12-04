import { useState, type FormEvent } from 'react';
import { Check, Circle, Eye, Layers3, List, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useResource } from '../../state/context';
import {
  DataTable,
  ErrorBox,
  ExportButton,
  Loading,
  Modal,
  SearchInput,
} from '../../components/ui';
import { api, send } from '../../services/api';
import { Fields } from './Entities';

type Category = { id: string; name: string; active: boolean };
type Product = { id: string; categoryId: string; active: boolean };
const categoryFields = [
  { key: 'name', label: 'Nombre' },
  { key: 'active', label: 'Categoría activa', type: 'checkbox' },
];

export default function AdminCategories() {
  const { user, reload } = useApp();
  const { data: categories, loading, error } = useResource<Category[]>('/admin/categories');
  const {
    data: products,
    loading: productsLoading,
    error: productsError,
  } = useResource<Product[]>('/admin/products');
  const [term, setTerm] = useState('');
  const [state, setState] = useState<'all' | 'active' | 'inactive'>('all');
  const [editing, setEditing] = useState<Category | null | undefined>(undefined);
  const [form, setForm] = useState<{ name: string; active: boolean }>({ name: '', active: true });
  const [detail, setDetail] = useState<Category | null>(null);
  const [confirm, setConfirm] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading || productsLoading) return <Loading />;
  if (error || productsError) return <ErrorBox message={error || productsError} />;

  const all = categories || [];
  const activeCount = all.filter((category) => category.active).length;
  const inactiveCount = all.length - activeCount;
  const rows = all.filter(
    (category) =>
      category.name.toLocaleLowerCase('es-PE').includes(term.toLocaleLowerCase('es-PE')) &&
      (state === 'all' || (state === 'active' ? category.active : !category.active)),
  );
  const open = (category: Category | null = null) => {
    setEditing(category);
    setForm(
      category ? { name: category.name, active: category.active } : { name: '', active: true },
    );
    setFormError('');
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      await send(
        '/admin/categories' + (editing ? '/' + editing.id : ''),
        form,
        editing ? 'PATCH' : 'POST',
      );
      setEditing(undefined);
      reload();
      toast.success(editing ? 'Categoría actualizada' : 'Categoría registrada');
    } catch (reason: any) {
      setFormError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const columns = [
    {
      label: 'Nombre',
      render: (category: Category) => (
        <div className="category-name">
          <span>{category.name.trim().slice(0, 2).toUpperCase()}</span>
          <strong>{category.name}</strong>
        </div>
      ),
    },
    {
      label: 'Estado',
      render: (category: Category) => (
        <span className={'client-status ' + (category.active ? 'active' : 'inactive')}>
          <i />
          {category.active ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      label: 'Acciones',
      render: (category: Category) => (
        <div className="client-actions">
          <button
            className="view"
            aria-label={'Ver categoría ' + category.name}
            onClick={() => setDetail(category)}
          >
            <Eye size={18} />
          </button>
          {user.role === 'ADMIN' && (
            <button
              className="edit"
              aria-label={'Editar categoría ' + category.name}
              onClick={() => open(category)}
            >
              <Pencil size={17} />
            </button>
          )}
          {user.role === 'ADMIN' && category.active && (
            <button
              className="deactivate"
              aria-label={'Desactivar categoría ' + category.name}
              onClick={() => setConfirm(category)}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="orders-view clients-view categories-view">
      <header className="orders-hero clients-hero categories-hero">
        <div className="orders-hero-title clients-hero-title categories-hero-title">
          <span>GESTIÓN DE CATEGORÍAS</span>
          <h1>Categorías</h1>
          <p>Agrupa tus productos para encontrarlos con facilidad.</p>
        </div>
        <div className="orders-banner clients-banner categories-banner">
          <span className="orders-banner-icon clients-banner-icon categories-banner-icon">
            <Layers3 size={51} />
          </span>
          <strong>
            Organiza tu catálogo
            <br />
            <em>por categorías</em>
          </strong>
        </div>
      </header>
      <div className="orders-stats clients-stats categories-stats">
        {[
          ['Total de categorías', all.length, Layers3],
          ['Categorías activas', activeCount, Check],
          ['Categorías inactivas', inactiveCount, X],
        ].map(([label, value, Icon]: any, index) => (
          <article
            className={'orders-stat clients-stat categories-stat categories-stat-' + index}
            key={label}
          >
            <span className="orders-stat-icon">
              <Icon size={30} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>
      <section className="orders-panel clients-panel categories-panel">
        <div className="orders-panel-top clients-panel-top categories-panel-top">
          <div className="orders-tabs clients-tabs categories-tabs">
            {[
              ['all', `Todas (${all.length})`, List],
              ['active', `Activas (${activeCount})`, Circle],
              ['inactive', `Inactivas (${inactiveCount})`, Circle],
            ].map(([value, label, Icon]: any) => (
              <button
                key={value}
                className={state === value ? 'active' : ''}
                onClick={() => setState(value)}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
          <div className="orders-panel-actions clients-panel-actions categories-panel-actions">
            <ExportButton
              rows={rows.map(({ name, active }) => ({
                nombre: name,
                estado: active ? 'Activo' : 'Inactivo',
              }))}
              name="categorias"
            />
            {user.role === 'ADMIN' && (
              <button className="btn primary" onClick={() => open()}>
                <Plus size={21} />
                Añadir categoría
              </button>
            )}
          </div>
        </div>
        <div className="orders-filters clients-filters categories-filters">
          <SearchInput
            value={term}
            onChange={setTerm}
            placeholder="Buscar categorías por nombre…"
          />
        </div>
        <DataTable
          key={[state, term].join('|')}
          rows={rows}
          columns={columns}
          pageSize={6}
          numberedPagination
          emptyText="Las categorías registradas aparecerán aquí"
        />
      </section>
      {detail && (
        <Modal title={'Categoría: ' + detail.name} onClose={() => setDetail(null)}>
          <div className="client-detail-list">
            <div>
              <span>Nombre</span>
              <strong>{detail.name}</strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{detail.active ? 'Activa' : 'Inactiva'}</strong>
            </div>
            <div>
              <span>Productos registrados</span>
              <strong>
                {(products || []).filter((product) => product.categoryId === detail.id).length}
              </strong>
            </div>
            <div>
              <span>Productos activos</span>
              <strong>
                {
                  (products || []).filter(
                    (product) => product.categoryId === detail.id && product.active,
                  ).length
                }
              </strong>
            </div>
          </div>
        </Modal>
      )}
      {editing !== undefined && (
        <Modal
          title={(editing ? 'Editar' : 'Añadir') + ' categoría'}
          onClose={() => !busy && setEditing(undefined)}
        >
          <form onSubmit={save}>
            <Fields
              fields={categoryFields}
              form={form}
              setForm={setForm}
              editing={Boolean(editing)}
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
                onClick={() => setEditing(undefined)}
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
      {confirm && (
        <Modal title="Desactivar categoría" onClose={() => !busy && setConfirm(null)}>
          <p className="confirm-copy">
            Se desactivará <strong>{confirm.name}</strong>. Sus productos conservarán su categoría.
          </p>
          <div className="form-actions">
            <button className="btn secondary" disabled={busy} onClick={() => setConfirm(null)}>
              Volver
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api('/admin/categories/' + confirm.id, { method: 'DELETE' });
                  setConfirm(null);
                  reload();
                  toast.success('Categoría desactivada');
                } catch (reason: any) {
                  toast.error(reason.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Confirmar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
