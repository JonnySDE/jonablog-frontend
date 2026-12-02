import '@dashboard/view/dashboard.css';
import { IconCopy, IconFileEdit, IconPlus, IconTrash } from '@shared/view/SvgIcons';
import { useDashboardViewModel } from '@dashboard/viewmodel/useDashboardViewModel';
import { dashboardDataService } from '@dashboard/service/dashboard-data.service';
import type { PostStatus, StatusFilter } from '@dashboard/model/dashboard.model';

interface DashboardViewProps {
  onNotify: (text: string) => void;
  onOpenEditor: (postId: number | null) => void;
}

const STATUS_LABEL: Record<PostStatus, string> = {
  published: 'Publicado',
  draft: 'Borrador',
  review: 'En revisión',
};

const TABS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'published', label: 'Publicadas' },
  { key: 'draft', label: 'Borradores' },
];

export function DashboardView({ onNotify, onOpenEditor }: DashboardViewProps) {
  const vm = useDashboardViewModel(onNotify);
  const items = vm.list?.items ?? [];
  const total = vm.list?.total ?? 0;
  const counts = vm.list?.counts ?? { all: 0, published: 0, draft: 0 };
  const from = total === 0 ? 0 : (vm.page - 1) * vm.pageSize + 1;
  const to = Math.min(vm.page * vm.pageSize, total);
  const metricsOn = vm.stats?.available === true;
  const rangeDays = vm.range === '7d' ? 7 : 14;

  return (
    <div className="dash">
      <header className="dash-header">
        <div>
          <h1>Dashboard</h1>
          <p>Resumen general y gestión de publicaciones.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onOpenEditor(null)}>
          <IconPlus size={14} /> Nueva entrada
        </button>
      </header>

      {vm.error && (
        <div className="dash-alert" role="alert">
          {vm.error}
          <button type="button" className="btn btn-sm" onClick={vm.refresh}>
            Reintentar
          </button>
        </div>
      )}

      <div className="dash-top">
        <div className="dash-stats">
          <article className="dash-card dash-stat">
            <span>Entradas publicadas</span>
            <strong>{counts.published}</strong>
          </article>
          <article className="dash-card dash-stat">
            <span>Borradores activos</span>
            <strong>{counts.draft}</strong>
          </article>
          <article className="dash-card dash-stat">
            <span>Lecturas totales</span>
            <strong>{metricsOn ? (vm.stats?.totalReads ?? 0).toLocaleString('en-US') : '—'}</strong>
          </article>
        </div>

        <section className="dash-card dash-chart" aria-label="Actividad de lectura">
          <div className="dash-chart-head">
            <h2>Actividad de lectura (últimos {rangeDays} días)</h2>
            <select
              className="form-input dash-select"
              value={vm.range}
              onChange={(e) => vm.setRange(e.target.value as '7d' | '14d')}
            >
              <option value="7d">7 días</option>
              <option value="14d">14 días</option>
            </select>
          </div>
          {vm.stats && !metricsOn && (
            <p className="dash-chart-note">Métricas no disponibles: {vm.stats.message || 'sin conexión con la API de Métricas'}.</p>
          )}
          <div className="dash-bars">
            {vm.activity.map((d) => (
              <div
                className="dash-bar-col"
                key={d.date}
                data-tooltip={`${d.date}: ${d.value.toLocaleString('en-US')} lecturas`}
              >
                <div
                  className={`dash-bar ${metricsOn && d.value > 0 && d.value === vm.maxActivity ? 'peak' : ''}`}
                  style={{ height: `${Math.max(4, (d.value / vm.maxActivity) * 100)}%` }}
                />
                <span>{d.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="dash-card dash-table-card">
        <div className="dash-table-toolbar">
          <div className="dash-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={vm.status === t.key}
                className={vm.status === t.key ? 'active' : ''}
                onClick={() => vm.changeStatus(t.key)}
              >
                {t.label} <small>({counts[t.key]})</small>
              </button>
            ))}
          </div>
          <input
            className="form-input dash-search"
            placeholder="Buscar entradas..."
            value={vm.query}
            onChange={(e) => vm.changeQuery(e.target.value)}
          />
        </div>

        <div className={`dash-table-wrap ${vm.loading ? 'is-loading' : ''}`}>
          <table className="dash-table">
            <thead>
              <tr>
                <th>Título de la entrada</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th className="num">Lecturas</th>
                <th>Fecha</th>
                <th className="actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => {
                const reads = dashboardDataService.readsFor(p, vm.stats);
                return (
                  <tr key={p.id}>
                    <td className="title-cell">{p.title}</td>
                    <td>{p.category ? <span className="dash-chip">{p.category}</span> : '—'}</td>
                    <td>
                      <span className={`dash-status ${p.status}`}>
                        <i /> {STATUS_LABEL[p.status]}
                      </span>
                    </td>
                    <td className="num">{p.status === 'published' && reads !== null ? reads.toLocaleString('en-US') : '—'}</td>
                    <td>{dashboardDataService.formatDate(p.date)}</td>
                    <td className="actions-col">
                      <button type="button" className="btn btn-icon btn-sm" data-tooltip="Editar" aria-label={`Editar ${p.title}`} onClick={() => onOpenEditor(p.id)}>
                        <IconFileEdit size={13} />
                      </button>
                      <button type="button" className="btn btn-icon btn-sm" data-tooltip="Duplicar" aria-label={`Duplicar ${p.title}`} onClick={() => vm.duplicatePost(p.id)}>
                        <IconCopy size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-icon btn-sm btn-danger-ghost"
                        data-tooltip="Eliminar"
                        aria-label={`Eliminar ${p.title}`}
                        onClick={() => {
                          if (window.confirm(`¿Eliminar "${p.title}"? Esta acción no se puede deshacer.`)) vm.deletePost(p.id);
                        }}
                      >
                        <IconTrash size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="dash-empty">
                    {vm.loading ? 'Cargando entradas…' : vm.query || vm.status !== 'all' ? 'No hay entradas que coincidan.' : 'Aún no hay entradas. Crea la primera con “Nueva entrada”.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="dash-pager">
          <span>
            Mostrando {from} a {to} de {total} entradas
          </span>
          <div>
            <button type="button" className="btn btn-sm" disabled={vm.page <= 1} onClick={() => vm.setPage(vm.page - 1)}>
              Anterior
            </button>
            <button type="button" className="btn btn-sm" disabled={vm.page >= vm.totalPages} onClick={() => vm.setPage(vm.page + 1)}>
              Siguiente
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
