import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert, UserCog } from 'lucide-react';
import { Button, Card } from '../components/ui/primitives';
import { ROLE_LABEL } from '../lib/labels';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';
import type { Role } from '../types';

export default function Unauthorized() {
  const { user, session, logout, loginDemo } = useAuth();
  const { toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { from?: string; required?: Role[] } | null) ?? {};
  const required = state.required ?? [];

  const switchDemo = async (role: Role) => {
    const res = await loginDemo(role);
    if (res.ok) {
      toast({ title: `Demo ${ROLE_LABEL[role].toLowerCase()} session`, description: 'Switched demo persona.', variant: 'default' });
      navigate(state.from ?? '/overview', { replace: true });
    }
  };

  return (
    <Card className="mx-auto max-w-lg p-6 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
        <ShieldAlert className="h-5 w-5" aria-hidden />
      </div>
      <h1 className="text-base font-semibold text-slate-900 dark:text-white">You do not have access to this page</h1>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {state.from && <code className="font-mono">{state.from}</code>} is restricted to{' '}
        <strong className="font-medium text-slate-700 dark:text-slate-200">{required.map((r) => ROLE_LABEL[r]).join(' and ') || 'authorized roles'}</strong>. You are signed in as{' '}
        <strong className="font-medium text-slate-700 dark:text-slate-200">{user ? ROLE_LABEL[user.role] : 'a guest'}</strong>.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button variant="primary" size="sm" onClick={() => navigate('/overview', { replace: true })}>
          Go to my dashboard
        </Button>
        {session?.demo && required.length > 0 && (
          <Button variant="secondary" size="sm" icon={UserCog} onClick={() => switchDemo(required[0])}>
            Switch to demo {ROLE_LABEL[required[0]].toLowerCase()}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={LogOut}
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
        >
          Sign out
        </Button>
      </div>
    </Card>
  );
}
