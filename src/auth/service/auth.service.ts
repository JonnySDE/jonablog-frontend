import type { AuthUser, LoginResponse } from '@auth/model/auth.model';
import { apiClient } from '@shared/service/api-client.service';

export const authService = {
  hasToken(): boolean {
    return Boolean(apiClient.getToken());
  },

  async login(email: string, password: string): Promise<AuthUser> {
    const res = await apiClient.request<LoginResponse>('POST', '/auth/login', { email, password }, false);
    apiClient.setToken(res.accessToken);
    return res.user;
  },

  me(): Promise<AuthUser> {
    return apiClient.get<AuthUser>('/auth/me');
  },

  logout(): void {
    apiClient.clearToken();
  },
};
