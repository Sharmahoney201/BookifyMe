import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Sends signed-out visitors back to the home page (same as the original tab guard). */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}
