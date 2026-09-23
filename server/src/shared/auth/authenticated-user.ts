import { ApiException } from '../http/exception.js';

export interface AuthenticatedUser {
  id: string;
  role: 'customer' | 'admin';
}

export function toAuthenticatedUser(value: {
  id: string;
  role: string;
}): AuthenticatedUser {
  if (value.role !== 'customer' && value.role !== 'admin') {
    throw ApiException.internal(
      `Unknown role "${value.role}" on authenticated user`,
    );
  }

  return { id: value.id, role: value.role };
}
