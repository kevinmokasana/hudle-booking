import type { Role } from './user.entity';

/** The user shape that leaves the API. Never includes the password hash. */
export interface PublicUser {
  id: number;
  username: string;
  fullName: string;
  phone: string;
  role: Role;
  createdAt: Date;
}

export const AUTH_COOKIE = 'token';
