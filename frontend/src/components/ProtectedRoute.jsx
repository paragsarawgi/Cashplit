import { Navigate } from "react-router";
import useAuth from "../hooks/useAuth";

function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();

  // Wait until the authentication check is complete.
  if (isLoading) {
    return <div>Checking authentication...</div>;
  }

  // Redirect unauthenticated users to Login.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Allow authenticated users to access the page.
  return children;
}

export default ProtectedRoute;
