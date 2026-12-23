import { request } from '@/shared/api/http';
import type { Tokens } from '@/shared/api/tokenStore';

export type Role = 'CLIENT' | 'SUPPORT' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  /** Until the client opens the link from the email, the bank refuses transfers and bill payments. */
  emailConfirmed: boolean;
  createdAt: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  firstName: string;
  lastName: string;
}

export const authApi = {
  login: (credentials: Credentials) =>
    request<Tokens>('/authentication/login', { method: 'POST', body: credentials, authenticated: false }),

  register: (registration: Registration) =>
    request<User>('/authentication/register', { method: 'POST', body: registration, authenticated: false }),

  logout: (refreshToken: string) =>
    request<undefined>('/authentication/logout', {
      method: 'POST',
      body: { refreshToken },
      authenticated: false,
    }),

  requestPasswordReset: (email: string) =>
    request<undefined>('/authentication/password-reset', {
      method: 'POST',
      body: { email },
      authenticated: false,
    }),

  confirmPasswordReset: (token: string, newPassword: string) =>
    request<undefined>('/authentication/password-reset/confirm', {
      method: 'POST',
      body: { token, newPassword },
      authenticated: false,
    }),

  confirmEmail: (token: string) =>
    request<undefined>('/authentication/email-confirmation/confirm', {
      method: 'POST',
      body: { token },
      authenticated: false,
    }),

  resendEmailConfirmation: () => request<undefined>('/users/me/email-confirmation', { method: 'POST' }),

  currentUser: () => request<User>('/users/me'),
};
