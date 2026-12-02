/**
 * Cliente HTTP de la API CMS (/admin/v1). Es la ÚNICA puerta del panel hacia el backend:
 * el token de sesión vive aquí y los secretos de las otras APIs (Generador, Métricas) nunca llegan al navegador.
 */
const RAW_BASE = (import.meta.env.VITE_CMS_API_URL as string | undefined) || 'http://localhost:8000';
export const API_BASE = RAW_BASE.trim().replace(/\/+$/, '');
const ADMIN = `${API_BASE}/admin/v1`;
const TOKEN_KEY = 'jonablog_cms_session_v1';

export const UNAUTHORIZED_EVENT = 'cms:unauthorized';

export class ApiError extends Error {
  status: number;
  code: string;
  detail?: string;
  fields: { field: string; message: string }[];

  constructor(status: number, code: string, message: string, detail?: string, fields: { field: string; message: string }[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.fields = fields;
  }
}

let memoryToken: string | null = null;

export const apiClient = {
  getToken(): string | null {
    if (memoryToken) return memoryToken;
    try {
      memoryToken = window.localStorage.getItem(TOKEN_KEY);
    } catch {
      /* almacenamiento bloqueado: la sesión vive solo en memoria */
    }
    return memoryToken;
  },

  setToken(token: string): void {
    memoryToken = token;
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* se ignora */
    }
  },

  clearToken(): void {
    memoryToken = null;
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* se ignora */
    }
  },

  async request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = apiClient.getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let response: Response;
    try {
      response = await fetch(`${ADMIN}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(
        0,
        'NETWORK',
        'No se pudo conectar con la API CMS',
        `Revisa que esté encendida y que VITE_CMS_API_URL apunte a ${API_BASE}`,
      );
    }

    if (response.status === 204) return undefined as T;

    let data: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const err = (data || {}) as { code?: string; message?: string; detail?: string; errors?: { field: string; message: string }[] };
      if (response.status === 401 && auth && token && err.code !== 'INVALID_CREDENTIALS') {
        apiClient.clearToken();
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: err.code }));
      }
      throw new ApiError(
        response.status,
        err.code || 'HTTP_ERROR',
        err.message || `Error ${response.status}`,
        err.detail || undefined,
        err.errors || [],
      );
    }
    return data as T;
  },

  get<T>(path: string): Promise<T> {
    return apiClient.request<T>('GET', path);
  },
  post<T>(path: string, body?: unknown): Promise<T> {
    return apiClient.request<T>('POST', path, body ?? {});
  },
  put<T>(path: string, body: unknown): Promise<T> {
    return apiClient.request<T>('PUT', path, body);
  },
  del(path: string): Promise<void> {
    return apiClient.request<void>('DELETE', path);
  },

  /** Texto amigable para mostrar en un aviso. */
  describe(error: unknown): string {
    if (error instanceof ApiError) {
      const extra = error.fields.length ? `: ${error.fields.map((f) => `${f.field} ${f.message}`).join('; ')}` : error.detail ? ` (${error.detail})` : '';
      return `${error.message}${extra}`;
    }
    return error instanceof Error ? error.message : 'Error desconocido';
  },
};
