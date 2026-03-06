import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export const ProtectedRoute = ({ children, requireContact = false }) => {
  const { loading, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="trade-root grid min-h-screen place-items-center" data-testid="auth-loading-screen">
        <div className="glass-panel rounded-lg border border-border px-6 py-4 text-sm text-muted-foreground" data-testid="auth-loading-message">
          Preparing your export command center...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (requireContact && user && !user.contact_completed) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};
