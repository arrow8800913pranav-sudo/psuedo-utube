import type { RegisteredUser } from './user.model';

export type LoginCredentials = {
  password: string;
} & ({ email: string; username?: string } | { username: string; email?: string });

export interface RegistrationDetails {
  fullname: string;
  email: string;
  password: string;
  username: string;
  avatar: File;
  coverImage?: File;
}

export interface LoginData {
  user: RegisteredUser;
  accessToken: string;
  refreshToken: string;
}
