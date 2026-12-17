import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { PageSpinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

/** UI-only guard: the API guards are the real security. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }
  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!user) return <Navigate to="/signin?next=%2Fadmin" replace />;
  if (user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-5xl">🔒</p>
        <h1 className="mt-4 text-xl font-bold">Admins only</h1>
        <p className="mt-2 text-slate-600">Your account does not have access to the admin panel.</p>
      </div>
    );
  }
  return <>{children}</>;
}
