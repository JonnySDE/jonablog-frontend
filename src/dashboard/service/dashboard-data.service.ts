import type {
  ActivityRange,
  DayActivity,
  ManagedSite,
  PostListResponse,
  PostRow,
  StatsResponse,
  StatusFilter,
} from '@dashboard/model/dashboard.model';
import { apiClient } from '@shared/service/api-client.service';

/** Sitio único (JonaBlog). Para multi-blog en el futuro basta con agregar elementos aquí. */
export const INITIAL_MANAGED_SITES: ManagedSite[] = [
  { id: 'jonablog', name: 'JonaBlog', domain: 'jonablog.vercel.app', color: '#0a0a0a' },
];

export const PAGE_SIZE = 5;

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function localIsoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const dashboardDataService = {
  listPosts(status: StatusFilter, query: string, page: number): Promise<PostListResponse> {
    const params = new URLSearchParams({ page: String(page), per_page: String(PAGE_SIZE) });
    if (status !== 'all') params.set('status', status);
    if (query.trim()) params.set('q', query.trim());
    return apiClient.get<PostListResponse>(`/posts?${params.toString()}`);
  },

  getStats(range: ActivityRange): Promise<StatsResponse> {
    return apiClient.get<StatsResponse>(`/stats?days=${range === '7d' ? 7 : 14}`);
  },

  duplicatePost(id: number): Promise<PostRow> {
    return apiClient.post<PostRow>(`/posts/${id}/duplicate`);
  },

  deletePost(id: number): Promise<void> {
    return apiClient.del(`/posts/${id}`);
  },

  /** Rellena con 0 los días sin visitas para que la gráfica siempre tenga N barras ordenadas. */
  buildActivity(stats: StatsResponse | null, range: ActivityRange): DayActivity[] {
    const days = range === '7d' ? 7 : 14;
    const byDate = new Map((stats?.daily || []).map((p) => [p.date, p.value]));
    const out: DayActivity[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const date = localIsoDate(d);
      out.push({
        date,
        label: range === '7d' ? WEEKDAYS[d.getDay()] : String(d.getDate()),
        value: byDate.get(date) ?? 0,
      });
    }
    return out;
  },

  readsFor(row: PostRow, stats: StatsResponse | null): number | null {
    if (!stats?.available) return null;
    return stats.byPath[`/blog/${row.slug}/`] ?? 0;
  },

  formatDate(iso: string): string {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  },
};
