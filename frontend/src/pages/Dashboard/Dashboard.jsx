import { useEffect, useState } from "react";
import DashboardHeader from "../../components/layouts/DashboardHeader";
import DashboardOverview from "../../components/layouts/DashboardOverview";
import API_BASE_URL from "../../config/api";

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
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
  }, []);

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