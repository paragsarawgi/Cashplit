import { Navigate, useLocation } from "react-router";
import useAuth from "../hooks/useAuth";

// Only same-origin paths are allowed as redirect targets.
const getSafeReturnTo = (search) => {
  const params = new URLSearchParams(search);
  const returnTo = params.get("returnTo") || params.get("next");
  const isSafe =
    returnTo &&
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//") &&
    !returnTo.startsWith("/\\");
  return isSafe ? returnTo : "/dashboard";
};

function PublicRoute({ children }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Checking authentication...</div>;
  }

  // Authenticated users go to their original destination (e.g. a TripSplit
  // invitation), not blindly to the dashboard.
  if (user) {
    return <Navigate to={getSafeReturnTo(location.search)} replace />;
  }

  return children;
}

export default PublicRoute;