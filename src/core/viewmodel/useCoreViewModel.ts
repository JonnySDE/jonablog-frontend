import { useCallback, useEffect, useState } from 'react';
import type { AppModuleId, AppRoute, ThemeMode, ToastMessage } from '@core/model/app.model';
import { coreStorageService } from '@core/service/core-storage.service';

export function useCoreViewModel() {
  const [route, setRoute] = useState<AppRoute>(() => coreStorageService.resolveInitialRoute());
  const [theme, setTheme] = useState<ThemeMode>(() => coreStorageService.loadTheme());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(false);

  useEffect(() => {
    coreStorageService.applyTheme(theme);
    coreStorageService.saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    coreStorageService.syncHash(route);
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(coreStorageService.resolveInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleNavCollapsed = useCallback(() => {
    setNavCollapsed((prev) => !prev);
  }, []);

  const navigateTo = useCallback((moduleId: AppModuleId) => {
    // Entrar al editor desde el menú abre una entrada nueva; se conserva la abierta si ya estás en él.
    setRoute((prev) => ({ module: moduleId, postId: moduleId === 'editor' ? prev.postId : null }));
  }, []);

  /** Abre el editor con una entrada existente (id) o con una nueva (null). */
  const openEditor = useCallback((postId: number | null) => {
    setRoute({ module: 'editor', postId });
  }, []);

  /** El editor avisa cuando una entrada nueva recibe su id al guardarse (sin recargarlo). */
  const setEditingPostId = useCallback((postId: number | null) => {
    setRoute((prev) => (prev.module === 'editor' && prev.postId !== postId ? { module: 'editor', postId } : prev));
  }, []);

  const notify = useCallback((text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
  }, []);

  return {
    activeModule: route.module,
    editingPostId: route.postId,
    theme,
    toasts,
    navCollapsed,
    toggleTheme,
    toggleNavCollapsed,
    navigateTo,
    openEditor,
    setEditingPostId,
    notify,
  };
}
