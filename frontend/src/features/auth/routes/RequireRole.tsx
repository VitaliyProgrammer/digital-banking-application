import { Navigate, Outlet } from 'react-router';
import type { Role } from '../api/authApi';
import { useCurrentUser } from '../model/AuthContext';

interface RequireRoleProps {
  roles: readonly Role[];
  /** Where the others belong. */
  otherwise: string;
}

/** Keeps clients and employees on their own screens. Only for convenience: the bank checks the role of every call. */
export function RequireRole({ roles, otherwise }: RequireRoleProps) {
  const user = useCurrentUser();
  return roles.includes(user.role) ? <Outlet /> : <Navigate to={otherwise} replace />;
}
