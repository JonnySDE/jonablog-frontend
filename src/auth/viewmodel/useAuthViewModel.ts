import { useCallback, useEffect, useState } from 'react';
import type { AuthStatus, AuthUser } from '@auth/model/auth.model';
import { authService } from '@auth/service/auth.service';
import { ApiError, UNAUTHORIZED_EVENT, apiClient } from '@shared/service/api-client.service';

export function useAuthViewModel(onNotify: (text: string) => void) {
  const [status, setStatus] = useState<AuthStatus>(() => (authService.hasToken() ? 'checking' : 'anonymous'));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  // Si ya hay un token guardado, se valida con el servidor antes de mostrar el panel.
  useEffect(() => {
    if (status !== 'checking') return;
    let cancelled = false;
    authService
      .me()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setStatus('authenticated');
      })
      .catch((e) => {
        if (cancelled) return;
        // Sin red: no se borra la sesión; se avisa y se deja intentar de nuevo
        if (e instanceof ApiError && e.status === 0) {
          setError(apiClient.describe(e));
          setStatus('anonymous');
          return;
        }
        authService.logout();
        setStatus('anonymous');
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  // Cualquier 401 posterior (sesión vencida) devuelve al login.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setStatus('anonymous');
      setError('Tu sesión expiró. Inicia sesión de nuevo.');
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setBusy(true);
    setError('');
    try {
      const u = await authService.login(email.trim(), password);
      setUser(u);
      setStatus('authenticated');
    } catch (e) {
      setError(apiClient.describe(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setError('');
    setStatus('anonymous');
    onNotify('Sesión cerrada');
  }, [onNotify]);

  return { status, user, error, busy, login, logout };
}
