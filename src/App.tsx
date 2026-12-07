import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './components/auth/RequireAuth';
import { AppShell, Toasts } from './components/layout/AppShell';
import { MotionProvider } from './components/motion/MotionSystem';
import { ROLES_REVIEW } from './lib/access';
import { AuthProvider } from './store/auth';
import { AppProvider } from './store/store';
import { Spinner } from './components/ui/primitives';

const Administration = lazy(() => import('./pages/Administration'));
const Ask = lazy(() => import('./pages/Ask'));
const Bookmarks = lazy(() => import('./pages/Bookmarks'));
const Compare = lazy(() => import('./pages/Compare'));
const ConflictDetail = lazy(() => import('./pages/ConflictDetail'));
const Conflicts = lazy(() => import('./pages/Conflicts'));
const DocumentViewer = lazy(() => import('./pages/DocumentViewer'));
const Eligibility = lazy(() => import('./pages/Eligibility'));
const Graph = lazy(() => import('./pages/Graph'));
const Impact = lazy(() => import('./pages/Impact'));
const Library = lazy(() => import('./pages/Library'));
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Overview = lazy(() => import('./pages/Overview'));
const Register = lazy(() => import('./pages/Register'));
const Reports = lazy(() => import('./pages/Reports'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Settings = lazy(() => import('./pages/Settings'));
const Timeline = lazy(() => import('./pages/Timeline'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('./pages/VerifyEmail').then((module) => ({ default: module.ForgotPassword })));

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <MotionProvider>
          <HashRouter>
            <Suspense fallback={<div className="grid min-h-screen place-items-center"><Spinner className="h-6 w-6 text-indigo-600" /></div>}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route element={<RequireAuth><AppShell /></RequireAuth>}>
                  <Route path="/overview" element={<Overview />} />
                  <Route path="/ask" element={<Ask />} />
                  <Route path="/library" element={<Library />} />
                  <Route path="/library/:docId" element={<DocumentViewer />} />
                  <Route path="/conflicts" element={<RequireAuth allow={ROLES_REVIEW}><Conflicts /></RequireAuth>} />
                  <Route path="/conflicts/:conflictId" element={<RequireAuth allow={ROLES_REVIEW}><ConflictDetail /></RequireAuth>} />
                  <Route path="/timeline" element={<Timeline />} />
                  <Route path="/graph" element={<Graph />} />
                  <Route path="/compare" element={<Compare />} />
                  <Route path="/eligibility" element={<Eligibility />} />
                  <Route path="/impact" element={<RequireAuth allow={ROLES_REVIEW}><Impact /></RequireAuth>} />
                  <Route path="/bookmarks" element={<Bookmarks />} />
                  <Route path="/reports" element={<RequireAuth allow={ROLES_REVIEW}><Reports /></RequireAuth>} />
                  <Route path="/administration" element={<RequireAuth allow={ROLES_REVIEW}><Administration /></RequireAuth>} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />
                  <Route path="*" element={<Navigate to="/overview" replace />} />
                </Route>
              </Routes>
            </Suspense>
            <Toasts />
          </HashRouter>
        </MotionProvider>
      </AppProvider>
    </AuthProvider>
  );
}
