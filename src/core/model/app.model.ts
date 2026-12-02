export type AppModuleId =
  | 'dashboard'
  | 'editor'
  | 'templates'
  | 'taxonomy'
  | 'pages'
  | 'media'
  | 'publish';

export interface AppRoute {
  module: AppModuleId;
  /** Id de la entrada abierta en el editor (null = entrada nueva). */
  postId: number | null;
}

export type ThemeMode = 'light' | 'dark';

export interface ToastMessage {
  id: string;
  text: string;
}

export interface CoreAppState {
  activeModule: AppModuleId;
  theme: ThemeMode;
  toasts: ToastMessage[];
}
