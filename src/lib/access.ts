export const ROLES_ALL = ['student', 'faculty', 'administrator'] as const;
export const ROLES_REVIEW = ['faculty', 'administrator'] as const;
export const ROLES_ADMIN = ['administrator'] as const;

import type { Role } from '../types';

/** Routes that require more than an authenticated session. */
export const ROUTE_ACCESS: { path: string; roles: readonly Role[] }[] = [
  { path: '/conflicts', roles: ROLES_REVIEW },
  { path: '/impact', roles: ROLES_REVIEW },
  { path: '/reports', roles: ROLES_REVIEW },
  { path: '/administration', roles: ROLES_REVIEW },
];

export function canAccess(path: string, role: Role): boolean {
  const match = ROUTE_ACCESS.find((r) => path === r.path || path.startsWith(`${r.path}/`));
  return match ? match.roles.includes(role) : true;
}

