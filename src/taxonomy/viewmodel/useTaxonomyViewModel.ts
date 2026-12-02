import { useCallback, useEffect, useState } from 'react';
import type { Term, TermKind } from '@taxonomy/model/taxonomy.model';
import { taxonomyService } from '@taxonomy/service/taxonomy.service';
import { apiClient } from '@shared/service/api-client.service';

export function useTaxonomyViewModel(onNotify: (text: string) => void) {
  const [categories, setCategories] = useState<Term[]>([]);
  const [tags, setTags] = useState<Term[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const [c, t] = await Promise.all([taxonomyService.list('categories'), taxonomyService.list('tags')]);
      setCategories(c);
      setTags(t);
      setError('');
    } catch (e) {
      setError(apiClient.describe(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(
    async (action: () => Promise<unknown>, okText: string): Promise<boolean> => {
      try {
        await action();
        onNotify(okText);
        await reload();
        return true;
      } catch (e) {
        onNotify(apiClient.describe(e));
        return false;
      }
    },
    [onNotify, reload],
  );

  const create = useCallback(
    (kind: TermKind, name: string, parentId: number | null) =>
      run(() => taxonomyService.create(kind, name.trim(), parentId), kind === 'categories' ? 'Categoría creada' : 'Etiqueta creada'),
    [run],
  );
  const rename = useCallback(
    (kind: TermKind, term: Term, name: string) =>
      run(() => taxonomyService.update(kind, term.id, name.trim(), term.parentId), 'Cambios guardados'),
    [run],
  );
  const remove = useCallback(
    (kind: TermKind, term: Term) => run(() => taxonomyService.remove(kind, term.id), 'Eliminada'),
    [run],
  );

  return { categories, tags, loading, error, reload, create, rename, remove };
}
