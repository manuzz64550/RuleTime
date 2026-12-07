import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import type { Role } from '../../types';

/**
 * Route guard. Unauthenticated users are sent to the login page with the intended
 * destination preserved; authenticated users without the required role are sent to
 * the unauthorized page. In this prototype the check is client-side only.
 */
export function AuthSplash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" aria-hidden />
        <span className="text-xs text-slate-500 dark:text-slate-400">Restoring your session…</span>
      </div>
    </div>
  );
}

export function RequireAuth({ children, allow }: { children: ReactNode; allow?: readonly Role[] }) {
  const { status, user, reason } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <AuthSplash />;

  if (!user) {
    const query = reason ? `?reason=${reason}` : '';
    return <Navigate to={`/login${query}`} state={{ from: `${location.pathname}${location.search}` }} replace />;
  }

  if (allow && !allow.includes(user.role)) {
    return <Navigate to="/unauthorized" state={{ from: location.pathname, required: allow }} replace />;
  }

  return <>{children}</>;
}
