import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loading } from './ui';

// role: 'user' (any logged-in), 'student', 'admin', or 'guest' (only when logged out)
export default function ProtectedRoute({ role = 'user', children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (role === 'guest') {
    if (!user) return children;
    // Logged in on a guest page (e.g. right after logging in): go to ?next=..., the profile after sign-up, or the home page
    const next = new URLSearchParams(location.search).get('next');
    const home = user.role === 'admin' ? '/admin' : sessionStorage.getItem('sc-welcome') ? '/profile/edit' : '/dashboard';
    return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : home} replace />;
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (role === 'admin' && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  if (role === 'student' && user.role === 'admin') return <Navigate to="/admin" replace />;
  return children;
}
