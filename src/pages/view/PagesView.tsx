import '@shared/view/manage.css';
import { usePagesViewModel } from '@pages/viewmodel/usePagesViewModel';
import { IconFileEdit, IconPlus, IconTrash } from '@shared/view/SvgIcons';

interface Props {
  onNotify: (text: string) => void;
}

export function PagesView({ onNotify }: Props) {
  const vm = usePagesViewModel(onNotify);
  const f = vm.form;

  return (
    <div className="mg">
      <header className="mg-header">
        <div>
          <h1>Páginas</h1>
          <p>Páginas estáticas del blog (Acerca de, Contacto…). Aparecen en el sitio cuando están publicadas.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={vm.startNew}>
          <IconPlus size={14} /> Nueva página
        </button>
      </header>

      {vm.error && (
        <div className="mg-alert" role="alert">{vm.error}<button type="button" className="btn btn-sm" onClick={() => void vm.reload()}>Reintentar</button></div>
      )}

      <div className="mg-grid" style={{ gridTemplateColumns: f ? '1fr 1.4fr' : '1fr' }}>
        <section className="mg-card">
          <div className="mg-card-head"><h2>Todas las páginas <small style={{ color: 'var(--text-muted)' }}>({vm.pages.length})</small></h2></div>
          {vm.loading ? (
            <div className="mg-empty">Cargando…</div>
          ) : vm.pages.length === 0 ? (
            <div className="mg-empty">Aún no hay páginas. Crea la primera con “Nueva página”.</div>
          ) : (
            <ul className="mg-list">
              {vm.pages.map((p) => (
                <li key={p.id}>
                  <div className="grow">
                    <div className="name">{p.title}</div>
                    <div className="meta">/{p.slug}/ · {p.status === 'published' ? 'Publicada' : 'Borrador'} · orden {p.menuOrder}</div>
                  </div>
                  <button type="button" className="btn btn-icon btn-sm" data-tooltip="Editar" aria-label={`Editar ${p.title}`} onClick={() => vm.startEdit(p)}><IconFileEdit size={13} /></button>
                  <button type="button" className="btn btn-icon btn-sm btn-danger-ghost" data-tooltip="Eliminar" aria-label={`Eliminar ${p.title}`} onClick={() => { if (window.confirm(`¿Eliminar la página "${p.title}"?`)) void vm.remove(p); }}><IconTrash size={13} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {f && (
          <section className="mg-card">
            <div className="mg-card-head"><h2>{f.id ? 'Editar página' : 'Nueva página'}</h2></div>
            <div className="mg-editor">
              <label className="mg-label" htmlFor="pg-title">Título</label>
              <input id="pg-title" className="form-input" value={f.title} maxLength={300} onChange={(e) => vm.patch({ title: e.target.value })} />
              <div className="mg-row">
                <div>
                  <label className="mg-label" htmlFor="pg-slug">Dirección (slug)</label>
                  <input id="pg-slug" className="form-input" value={f.slug} placeholder="se genera del título" onChange={(e) => vm.patch({ slug: e.target.value })} />
                </div>
                <div>
                  <label className="mg-label" htmlFor="pg-status">Estado</label>
                  <select id="pg-status" className="form-input" value={f.status} onChange={(e) => vm.patch({ status: e.target.value as 'draft' | 'published' })}>
                    <option value="published">Publicada</option>
                    <option value="draft">Borrador</option>
                  </select>
                </div>
              </div>
              <div className="mg-row">
                <div>
                  <label className="mg-label" htmlFor="pg-parent">Página padre</label>
                  <select id="pg-parent" className="form-input" value={f.parentId} onChange={(e) => vm.patch({ parentId: e.target.value })}>
                    <option value="">Ninguna</option>
                    {vm.pages.filter((p) => p.id !== f.id).map((p) => (<option key={p.id} value={p.id}>{p.title}</option>))}
                  </select>
                </div>
                <div>
                  <label className="mg-label" htmlFor="pg-order">Orden en el menú</label>
                  <input id="pg-order" className="form-input" type="number" value={f.menuOrder} onChange={(e) => vm.patch({ menuOrder: e.target.value })} />
                </div>
              </div>
              <label className="mg-label" htmlFor="pg-body">Contenido</label>
              <textarea id="pg-body" className="form-input" value={f.body} onChange={(e) => vm.patch({ body: e.target.value })} placeholder={'## Un título\n\nUn párrafo con **negritas**, *cursiva* y [enlaces](https://ejemplo.com).\n\n- Una lista\n- Otra línea'} />
              <p className="mg-hint">Formato sencillo: ## título, ### subtítulo, - listas, &gt; citas, ``` código ```, --- separador.</p>
              <div className="mg-actions">
                <button type="button" className="btn btn-primary" disabled={vm.saving || !f.title.trim()} onClick={() => void vm.save()}>{vm.saving ? 'Guardando…' : 'Guardar página'}</button>
                <button type="button" className="btn" onClick={vm.cancel}>Cancelar</button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
