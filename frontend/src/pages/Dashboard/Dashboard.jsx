import { useEffect, useState } from "react";
import LockOutlinedRounded from "@mui/icons-material/LockOutlined";
import DashboardHeader from "../../components/layouts/DashboardHeader";
import DashboardOverview from "../../components/layouts/DashboardOverview";
import Button from "../../components/common/Button";
import useAuth from "../../hooks/useAuth";
import API_BASE_URL from "../../config/api";
import "./Dashboard.css";

function Dashboard() {
  const { user, isLoading } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let isCurrent = true;

    const loadDashboard = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/dashboard`, {
          credentials: "include",
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to load your dashboard.");
        }
        if (isCurrent) {
          setDashboard(data);
        }
      } catch (loadError) {
        if (isCurrent) {
          setError(loadError.message);
        }
      }
    };

    loadDashboard();
    return () => {
      isCurrent = false;
    };
  }, [user]);

  if (isLoading) {
    return (
      <section className="dashboard-page">
        <p className="dashboard-feedback">Checking authentication...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="dashboard-page dashboard-page--guest">
        <div className="dashboard-auth-prompt">
          <div className="dashboard-auth-prompt__icon" aria-hidden="true">
            <LockOutlinedRounded />
          </div>
          <h1>Log in to view your dashboard</h1>
          <p>
            Sign in or create an account to access your saved BillSplits,
            GroupSplits, and TripSplits.
          </p>
          <div className="dashboard-auth-prompt__actions">
            <Button href="/login">Log in</Button>
            <Button variant="outline" href="/signup">
              Sign up
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-page">
      <DashboardHeader />
      {error ? (
        <p className="dashboard-feedback dashboard-feedback--error" role="alert">
          {error}
        </p>
      ) : dashboard ? (
        <DashboardOverview dashboard={dashboard} />
      ) : (
        <p className="dashboard-feedback">Loading your saved splits...</p>
      )}
    </section>
  );
}

export default Dashboard;
