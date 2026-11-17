import useAuth from "../../hooks/useAuth";
import GroupAddRounded from "@mui/icons-material/GroupAddRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import { Link } from "react-router";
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
        <Link className="dashboard-action-btn secondary" to="/billsplit">
          <ReceiptLongRounded />
          New BillSplit
        </Link>
        <Link className="dashboard-action-btn primary" to="/groupsplit">
          <GroupAddRounded />
          Create GroupSplit
        </Link>

        <Link className="dashboard-action-btn secondary" to="/tripsplit">
          <FlightTakeoffRounded />
          New TripSplit
        </Link>
      </div>
    </header>
  );
}

export default DashboardHeader;
