import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityRange,
  PostListResponse,
  StatsResponse,
  StatusFilter,
} from '@dashboard/model/dashboard.model';
import { PAGE_SIZE, dashboardDataService } from '@dashboard/service/dashboard-data.service';
import { apiClient } from '@shared/service/api-client.service';

export function useDashboardViewModel(onNotify: (text: string) => void) {
  const [list, setList] = useState<PostListResponse | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [range, setRange] = useState<ActivityRange>('7d');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const listRequest = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(t);
  }, [query]);

  // Entradas: se vuelve a pedir al cambiar filtro, búsqueda, página o tras duplicar/eliminar.
  useEffect(() => {
    const id = ++listRequest.current;
    setLoading(true);
    dashboardDataService
      .listPosts(status, debouncedQuery, page)
      .then((res) => {
        if (id !== listRequest.current) return; // llegó una respuesta vieja
        // Si borraste la última fila de la última página, retrocede una
        if (res.items.length === 0 && page > 1) {
          setPage(Math.max(1, res.totalPages));
          return;
        }
        setList(res);
        setError('');
      })
      .catch((e) => {
        if (id === listRequest.current) setError(apiClient.describe(e));
      })
      .finally(() => {
        if (id === listRequest.current) setLoading(false);
      });
  }, [status, debouncedQuery, page, reloadKey]);

  // Estadísticas de lectura (API Métricas, a través del CMS)
  useEffect(() => {
    let cancelled = false;
    dashboardDataService
      .getStats(range)
      .then((s) => {
        if (!cancelled) setStats(s);
      })
      .catch(() => {
        if (!cancelled) setStats({ available: false, message: 'No se pudieron cargar las métricas', totalReads: 0, daily: [], byPath: {} });
      });
    return () => {
      cancelled = true;
    };
  }, [range, reloadKey]);

  const activity = useMemo(() => dashboardDataService.buildActivity(stats, range), [stats, range]);
  const maxActivity = useMemo(() => Math.max(1, ...activity.map((d) => d.value)), [activity]);

  const changeStatus = useCallback((next: StatusFilter) => {
    setStatus(next);
    setPage(1);
  }, []);

  const changeQuery = useCallback((next: string) => {
    setQuery(next);
    setPage(1);
  }, []);

  const duplicatePost = useCallback(
    async (id: number) => {
      try {
        await dashboardDataService.duplicatePost(id);
        onNotify('Entrada duplicada como borrador');
        setReloadKey((k) => k + 1);
      } catch (e) {
        onNotify(apiClient.describe(e));
      }
    },
    [onNotify],
  );

  const deletePost = useCallback(
    async (id: number) => {
      try {
        await dashboardDataService.deletePost(id);
        onNotify('Entrada eliminada');
        setReloadKey((k) => k + 1);
      } catch (e) {
        onNotify(apiClient.describe(e));
      }
    },
    [onNotify],
  );

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    list,
    stats,
    loading,
    error,
    activity,
    maxActivity,
    range,
    setRange,
    status,
    changeStatus,
    query,
    changeQuery,
    page: list?.page ?? page,
    totalPages: list?.totalPages ?? 1,
    setPage,
    pageSize: PAGE_SIZE,
    duplicatePost,
    deletePost,
    refresh,
  };
}
