import type { AppModuleId, AppRoute, ThemeMode } from '@core/model/app.model';

const MODULES: AppModuleId[] = ['dashboard', 'editor', 'templates', 'taxonomy', 'pages', 'media', 'publish'];

const THEME_STORAGE_KEY = 'jonablog_cms_theme_mode_v1';

export const coreStorageService = {
  getItem<T>(key: string): T | null {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },

  setItem<T>(key: string, value: T): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  loadTheme(): ThemeMode {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  },

  saveTheme(theme: ThemeMode): void {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  },

  applyTheme(theme: ThemeMode): void {
    document.documentElement.dataset.theme = theme;
  },

  /** Lee la ruta del hash: #dashboard, #editor (nueva entrada) o #editor/12 (editar la entrada 12). */
  resolveInitialRoute(): AppRoute {
    const [name, id] = window.location.hash.replace('#', '').trim().split('/');
    const module = MODULES.includes(name as AppModuleId) ? (name as AppModuleId) : 'dashboard';
    const postId = module === 'editor' && id && /^\d+$/.test(id) ? Number(id) : null;
    return { module, postId };
  },

  syncHash(route: AppRoute): void {
    const hash = route.module === 'editor' && route.postId ? `#editor/${route.postId}` : `#${route.module}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  },
};
