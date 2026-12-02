import { useCallback, useEffect, useState } from 'react';
import type { PageForm, PageRecord } from '@pages/model/pages.model';
import { pagesService } from '@pages/service/pages.service';
import { apiClient } from '@shared/service/api-client.service';

const EMPTY: PageForm = { id: null, title: '', slug: '', status: 'published', parentId: '', menuOrder: '0', body: '' };

export function usePagesViewModel(onNotify: (text: string) => void) {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [form, setForm] = useState<PageForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setPages(await pagesService.list());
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

  const startNew = useCallback(() => setForm({ ...EMPTY }), []);

  const startEdit = useCallback((page: PageRecord) => {
    setForm({
      id: page.id,
      title: page.title,
      slug: page.slug,
      status: page.status,
      parentId: page.parentId ? String(page.parentId) : '',
      menuOrder: String(page.menuOrder),
      body: pagesService.blocksToMarkdown(page.blocks),
    });
  }, []);

  const patch = useCallback((changes: Partial<PageForm>) => setForm((f) => (f ? { ...f, ...changes } : f)), []);

  const save = useCallback(async () => {
    if (!form || !form.title.trim()) {
      onNotify('La página necesita un título');
      return;
    }
    setSaving(true);
    try {
      const saved = await pagesService.save(form);
      onNotify('Página guardada');
      setForm(null);
      await reload();
      return saved;
    } catch (e) {
      onNotify(apiClient.describe(e));
    } finally {
      setSaving(false);
    }
  }, [form, onNotify, reload]);

  const remove = useCallback(
    async (page: PageRecord) => {
      try {
        await pagesService.remove(page.id);
        onNotify('Página eliminada');
        if (form?.id === page.id) setForm(null);
        await reload();
      } catch (e) {
        onNotify(apiClient.describe(e));
      }
    },
    [form, onNotify, reload],
  );

  return { pages, form, loading, saving, error, reload, startNew, startEdit, patch, save, remove, cancel: () => setForm(null) };
}
