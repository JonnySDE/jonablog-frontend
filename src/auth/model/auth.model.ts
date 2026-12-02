export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export type AuthStatus = 'checking' | 'anonymous' | 'authenticated';
