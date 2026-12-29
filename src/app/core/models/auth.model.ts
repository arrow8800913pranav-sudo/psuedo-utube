import type { RegisteredUser } from './user.model';

export type LoginCredentials = {
  password: string;
} & ({ email: string; username?: string } | { username: string; email?: string });

export interface LoginData {
  user: RegisteredUser;
  accessToken: string;
  refreshToken: string;
}
