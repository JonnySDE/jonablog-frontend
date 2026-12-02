import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublishState } from '@publish/model/publish.model';
import { publishService } from '@publish/service/publish.service';
import { apiClient } from '@shared/service/api-client.service';

const POLL_MS = 2500;

export function usePublishViewModel(onNotify: (text: string) => void) {
  const [state, setState] = useState<PublishState | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const timer = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await publishService.status();
      setState(s);
      setError('');
      return s;
    } catch (e) {
      setError(apiClient.describe(e));
      return null;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Mientras el Generador construye, se consulta su estado cada pocos segundos
  useEffect(() => {
    if (state?.status !== 'running') return;
    timer.current = window.setTimeout(() => void refresh(), POLL_MS);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [state, refresh]);

  const publish = useCallback(async () => {
    setStarting(true);
    try {
      const s = await publishService.trigger();
      setState(s);
      setError('');
      if (s.status === 'not_configured') onNotify(s.message);
    } catch (e) {
      setError(apiClient.describe(e));
    } finally {
      setStarting(false);
    }
  }, [onNotify]);

  return { state, error, starting, publish, refresh };
}
