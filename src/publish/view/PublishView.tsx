import '@shared/view/manage.css';
import { usePublishViewModel } from '@publish/viewmodel/usePublishViewModel';
import { IconRocket } from '@shared/view/SvgIcons';

interface Props {
  onNotify: (text: string) => void;
}

const LABEL: Record<string, string> = {
  idle: 'Sin construcciones todavía',
  running: 'Construyendo…',
  succeeded: 'Última construcción correcta',
  failed: 'La última construcción falló',
  not_configured: 'Generador no configurado',
};

export function PublishView({ onNotify }: Props) {
  const vm = usePublishViewModel(onNotify);
  const s = vm.state;
  const busy = vm.starting || s?.status === 'running';
  const d = s?.detail;

  return (
    <div className="mg">
      <header className="mg-header">
        <div>
          <h1>Publicar blog</h1>
          <p>Guardar una entrada no cambia el sitio. Aquí le pides al Generador que lea el CMS, construya el blog y lo publique.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={busy || s?.status === 'not_configured'} onClick={() => void vm.publish()}>
          <IconRocket size={14} /> {busy ? 'Construyendo…' : 'Publicar blog'}
        </button>
      </header>

      {vm.error && (
        <div className="mg-alert" role="alert">{vm.error}<button type="button" className="btn btn-sm" onClick={() => void vm.refresh()}>Reintentar</button></div>
      )}

      <section className="mg-card pub-card" aria-live="polite">
        {!s ? (
          <div className="mg-empty">Consultando al Generador…</div>
        ) : (
          <>
            <div className="pub-state"><span className={`pub-dot ${s.status}`} />{LABEL[s.status] || s.status}</div>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{s.message}</p>
            {s.status === 'not_configured' && (
              <p className="mg-hint">En la API CMS define <code>GENERATOR_API_URL</code> y <code>GENERATOR_API_TOKEN</code> y vuelve a intentar.</p>
            )}
            {d && s.status !== 'not_configured' && (
              <dl className="pub-dl">
                {d.build_id && (<><dt>Construcción</dt><dd>{d.build_id}</dd></>)}
                {s.requestedAt && (<><dt>Iniciada</dt><dd>{new Date(s.requestedAt).toLocaleString()}</dd></>)}
                {d.completed_at && (<><dt>Terminada</dt><dd>{new Date(d.completed_at).toLocaleString()}</dd></>)}
                {d.counts && (<><dt>Contenido</dt><dd>{d.counts.posts} entradas · {d.counts.pages} páginas · {d.counts.categories} categorías · {d.counts.tags} etiquetas</dd></>)}
                {d.file_count != null && (<><dt>Archivos</dt><dd>{d.file_count}</dd></>)}
                {d.publish_state && (<><dt>Publicación</dt><dd>{d.publish_state}</dd></>)}
                {d.deployment_url && (<><dt>Sitio</dt><dd><a href={d.deployment_url.startsWith('http') ? d.deployment_url : `https://${d.deployment_url}`} target="_blank" rel="noopener noreferrer">{d.deployment_url}</a></dd></>)}
                {d.error?.message && (<><dt>Error</dt><dd style={{ color: 'var(--danger)' }}>{d.error.message}</dd></>)}
              </dl>
            )}
          </>
        )}
      </section>
    </div>
  );
}
