import type { PublishState } from '@publish/model/publish.model';
import { apiClient } from '@shared/service/api-client.service';

export const publishService = {
  status(): Promise<PublishState> {
    return apiClient.get<PublishState>('/publish/status');
  },
  trigger(): Promise<PublishState> {
    return apiClient.post<PublishState>('/publish');
  },
};
