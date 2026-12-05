import { ApiException } from '../http/exception.js';

/**
 * Who the request pipeline carries. `super_admin` is minted only by a manual
 * database update, never by the API, but once in place it satisfies every
 * admin-only route through the guard hierarchy.
 */
export type AuthenticatedRole = 'customer' | 'admin' | 'super_admin';

const ROLES: readonly AuthenticatedRole[] = [
  'customer',
  'admin',
  'super_admin',
];

export interface AuthenticatedUser {
  id: string;
  role: AuthenticatedRole;
}

export function toAuthenticatedUser(value: {
  id: string;
  role: string;
}): AuthenticatedUser {
  const role = ROLES.find((candidate) => candidate === value.role);

  if (role === undefined) {
    throw ApiException.internal(
      `Unknown role "${value.role}" on authenticated user`,
    );
  }

  return { id: value.id, role };
}
