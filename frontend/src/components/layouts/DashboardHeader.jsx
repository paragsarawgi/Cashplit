import useAuth from "../../hooks/useAuth";
import GroupAddRounded from "@mui/icons-material/GroupAddRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import "./DashboardHeader.css";

function DashboardHeader() {
  const { user } = useAuth();

  return (
    <header className="dashboard-header">
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome back, <span>{user?.username}!</span></h1>
          <p>
            Manage your groups, trips, and shared expenses in one place.
          </p>
        </div>
      </div>

      <div className="dashboard-actions">
        <button className="dashboard-action-btn primary">
          <GroupAddRounded />
          Create GroupSplit
        </button>

        <button className="dashboard-action-btn secondary">
          <FlightTakeoffRounded />
          Create TripSplit
        </button>
      </div>
    </header>
  );
}

export default DashboardHeader;
