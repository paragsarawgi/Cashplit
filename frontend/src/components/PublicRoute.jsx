import { Navigate } from "react-router";
import useAuth from "../hooks/useAuth";
function PublicRoute({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <div>Checking authentication...</div>;
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}
export default PublicRoute;