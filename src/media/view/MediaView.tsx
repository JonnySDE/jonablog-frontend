import { useRef } from 'react';
import '@shared/view/manage.css';
import { useMediaViewModel } from '@media/viewmodel/useMediaViewModel';
import { IconCopy, IconTrash, IconUploadCloud } from '@shared/view/SvgIcons';

interface Props {
  onNotify: (text: string) => void;
}

const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function MediaView({ onNotify }: Props) {
  const vm = useMediaViewModel(onNotify);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="mg">
      <header className="mg-header">
        <div>
          <h1>Medios</h1>
          <p>Imágenes subidas al CMS (máx. 5 MB: PNG, JPG, GIF, WEBP, AVIF). Las que pegas en una entrada también aparecen aquí.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={vm.uploading} onClick={() => input.current?.click()}>
          <IconUploadCloud size={14} /> {vm.uploading ? 'Subiendo…' : 'Subir imágenes'}
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" multiple hidden aria-label="Elegir imágenes" onChange={(e) => { if (e.target.files?.length) void vm.upload(e.target.files); e.target.value = ''; }} />
      </header>

      {vm.error && (
        <div className="mg-alert" role="alert">{vm.error}<button type="button" className="btn btn-sm" onClick={() => void vm.reload()}>Reintentar</button></div>
      )}

      <section className="mg-card">
        {vm.loading ? (
          <div className="mg-empty">Cargando…</div>
        ) : vm.items.length === 0 ? (
          <div className="media-drop">Todavía no hay imágenes. Usa “Subir imágenes”.</div>
        ) : (
          <div className="media-grid">
            {vm.items.map((m) => (
              <figure key={m.id} className="media-item" style={{ margin: 0 }}>
                <div className="media-thumb"><img src={m.url} alt={m.alt || m.filename} loading="lazy" /></div>
                <figcaption className="media-info">
                  <strong title={m.filename}>{m.filename}</strong>
                  <span>{kb(m.size)} · {m.mime.replace('image/', '').toUpperCase()}</span>
                  <div className="row">
                    <button type="button" className="btn btn-sm" style={{ flex: 1 }} onClick={() => void vm.copyUrl(m)}><IconCopy size={12} /> URL</button>
                    <button type="button" className="btn btn-icon btn-sm btn-danger-ghost" aria-label={`Eliminar ${m.filename}`} onClick={() => { if (window.confirm(`¿Eliminar "${m.filename}"? Si una entrada la usa, dejará de verse.`)) void vm.remove(m); }}><IconTrash size={12} /></button>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
