export type PostStatus = 'published' | 'draft' | 'review';

export type StatusFilter = 'all' | 'published' | 'draft';

export type ActivityRange = '7d' | '14d';

/** Sitio administrado. Hoy solo existe JonaBlog; el modelo permite sumar más en el futuro. */
export interface ManagedSite {
  id: string;
  name: string;
  domain: string;
  color: string;
}

/** Fila de la tabla de entradas (viene de GET /admin/v1/posts). */
export interface PostRow {
  id: number;
  title: string;
  slug: string;
  category: string;
  status: PostStatus;
  date: string; // yyyy-mm-dd
  readingMinutes: number;
  updatedAt: string;
}

export interface PostCounts {
  all: number;
  published: number;
  draft: number;
}

export interface PostListResponse {
  items: PostRow[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  counts: PostCounts;
}

/** Respuesta de GET /admin/v1/stats (datos reales de la API de Métricas). */
export interface StatsResponse {
  available: boolean;
  message?: string | null;
  totalReads: number;
  daily: { date: string; value: number }[];
  byPath: Record<string, number>;
}

export interface DayActivity {
  label: string;
  date: string;
  value: number;
}
