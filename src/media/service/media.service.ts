import type { MediaItem } from '@media/model/media.model';
import { apiClient } from '@shared/service/api-client.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'];

export const mediaService = {
  async list(): Promise<MediaItem[]> {
    return (await apiClient.get<{ items: MediaItem[] }>('/media')).items;
  },

  /** Devuelve un texto de error si el archivo no sirve (antes de subirlo). */
  validate(file: File): string | null {
    if (!ALLOWED.includes(file.type)) return `${file.name}: usa PNG, JPG, GIF, WEBP o AVIF`;
    if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: supera 5 MB`;
    return null;
  },

  async upload(file: File): Promise<MediaItem> {
    const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
    return apiClient.post<MediaItem>('/media', { filename: file.name, dataUrl, alt: '' });
  },

  remove(id: number): Promise<void> {
    return apiClient.del(`/media/${id}`);
  },
};
