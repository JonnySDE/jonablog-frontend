import { useCallback, useEffect, useState } from 'react';
import type { MediaItem } from '@media/model/media.model';
import { mediaService } from '@media/service/media.service';
import { apiClient } from '@shared/service/api-client.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

export function useMediaViewModel(onNotify: (text: string) => void) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setItems(await mediaService.list());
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

  const upload = useCallback(
    async (files: FileList | File[]) => {
      setUploading(true);
      let done = 0;
      for (const file of Array.from(files)) {
        const problem = mediaService.validate(file);
        if (problem) {
          onNotify(problem);
          continue;
        }
        try {
          await mediaService.upload(file);
          done += 1;
        } catch (e) {
          onNotify(`${file.name}: ${apiClient.describe(e)}`);
        }
      }
      setUploading(false);
      if (done) onNotify(done === 1 ? 'Imagen subida' : `${done} imágenes subidas`);
      await reload();
    },
    [onNotify, reload],
  );

  const remove = useCallback(
    async (item: MediaItem) => {
      try {
        await mediaService.remove(item.id);
        onNotify('Imagen eliminada');
        await reload();
      } catch (e) {
        onNotify(apiClient.describe(e));
      }
    },
    [onNotify, reload],
  );

  const copyUrl = useCallback(
    async (item: MediaItem) => {
      onNotify((await sharedUtilsService.copyText(item.url)) ? 'URL copiada' : item.url);
    },
    [onNotify],
  );

  return { items, loading, uploading, error, reload, upload, remove, copyUrl };
}
