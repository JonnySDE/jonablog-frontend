import { useState, type FormEvent } from 'react';
import '@shared/view/manage.css';
import type { Term, TermKind } from '@taxonomy/model/taxonomy.model';
import { useTaxonomyViewModel } from '@taxonomy/viewmodel/useTaxonomyViewModel';
import { IconFileEdit, IconTrash } from '@shared/view/SvgIcons';

interface Props {
  onNotify: (text: string) => void;
}

interface SectionProps {
  title: string;
  kind: TermKind;
  terms: Term[];
  categories: Term[];
  onCreate: (kind: TermKind, name: string, parentId: number | null) => Promise<boolean>;
  onRename: (kind: TermKind, term: Term, name: string) => Promise<boolean>;
  onRemove: (kind: TermKind, term: Term) => Promise<boolean>;
}

function TermSection({ title, kind, terms, categories, onCreate, onRename, onRemove }: SectionProps) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await onCreate(kind, name, kind === 'categories' && parentId ? Number(parentId) : null)) {
      setName('');
      setParentId('');
    }
  };

  const parentName = (t: Term) => categories.find((c) => c.id === t.parentId)?.name;

  return (
    <section className="mg-card">
      <div className="mg-card-head">
        <h2>{title} <small style={{ color: 'var(--text-muted)' }}>({terms.length})</small></h2>
      </div>
      <form className="mg-form" onSubmit={submit}>
        <input className="form-input" placeholder={kind === 'categories' ? 'Nueva categoría' : 'Nueva etiqueta'} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-label={`Nombre de ${title}`} />
        {kind === 'categories' && (
          <select className="form-input" value={parentId} onChange={(e) => setParentId(e.target.value)} aria-label="Categoría padre">
            <option value="">Sin categoría padre</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
        <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Agregar</button>
      </form>
      {terms.length === 0 ? (
        <div className="mg-empty">Todavía no hay {title.toLowerCase()}. Se crean aquí o al escribir una entrada.</div>
      ) : (
        <ul className="mg-list">
          {terms.map((t) => (
            <li key={t.id}>
              {editingId === t.id ? (
                <>
                  <input className="form-input grow" style={{ height: 32 }} value={editName} maxLength={80} autoFocus onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setEditingId(null); }} aria-label="Nuevo nombre" />
                  <button type="button" className="btn btn-sm btn-primary" disabled={!editName.trim()} onClick={async () => { if (await onRename(kind, t, editName)) setEditingId(null); }}>Guardar</button>
                  <button type="button" className="btn btn-sm" onClick={() => setEditingId(null)}>Cancelar</button>
                </>
              ) : (
                <>
                  <div className="grow">
                    <div className="name">{t.name}</div>
                    <div className="meta">/{t.slug}{parentName(t) ? ` · dentro de ${parentName(t)}` : ''} · {t.postCount} {t.postCount === 1 ? 'entrada' : 'entradas'}</div>
                  </div>
                  <button type="button" className="btn btn-icon btn-sm" data-tooltip="Renombrar" aria-label={`Renombrar ${t.name}`} onClick={() => { setEditingId(t.id); setEditName(t.name); }}>
                    <IconFileEdit size={13} />
                  </button>
                  <button type="button" className="btn btn-icon btn-sm btn-danger-ghost" data-tooltip="Eliminar" aria-label={`Eliminar ${t.name}`} onClick={() => { if (window.confirm(`¿Eliminar "${t.name}"? Las entradas conservarán su contenido pero quedarán sin esta ${kind === 'categories' ? 'categoría' : 'etiqueta'}.`)) void onRemove(kind, t); }}>
                    <IconTrash size={13} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TaxonomyView({ onNotify }: Props) {
  const vm = useTaxonomyViewModel(onNotify);
  return (
    <div className="mg">
      <header className="mg-header">
        <div>
          <h1>Categorías y etiquetas</h1>
          <p>Organiza las entradas. Solo aparecen en el blog las que tienen al menos una entrada publicada.</p>
        </div>
      </header>
      {vm.error && (
        <div className="mg-alert" role="alert">{vm.error}<button type="button" className="btn btn-sm" onClick={() => void vm.reload()}>Reintentar</button></div>
      )}
      {vm.loading ? (
        <div className="mg-empty">Cargando…</div>
      ) : (
        <div className="mg-grid">
          <TermSection title="Categorías" kind="categories" terms={vm.categories} categories={vm.categories} onCreate={vm.create} onRename={vm.rename} onRemove={vm.remove} />
          <TermSection title="Etiquetas" kind="tags" terms={vm.tags} categories={vm.categories} onCreate={vm.create} onRename={vm.rename} onRemove={vm.remove} />
        </div>
      )}
    </div>
  );
}
