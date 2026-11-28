import useAuth from "../../hooks/useAuth";
import GroupAddRounded from "@mui/icons-material/GroupAddRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import { Link } from "react-router";
import AccountSettings from "../AccountSettings";
import "./DashboardHeader.css";

function DashboardHeader() {
  const { user } = useAuth();

  return (
    <header className="dashboard-header">
      <div className="dashboard-welcome">
        <div className="dashboard-welcome-row">
          <h1>Welcome back, <span>{user?.username}!</span></h1>
          <AccountSettings />
        </div>
          <p>
            Manage your groups, trips, and shared expenses in one place.
          </p>
      </div>

      <div className="dashboard-actions">
        <Link className="dashboard-action-btn primary" to="/groupsplit">
          <GroupAddRounded />
          GroupSplit
        </Link>
        <Link className="dashboard-action-btn primary" to="/tripsplit">
          <FlightTakeoffRounded />
          TripSplit
        </Link>
        <Link className="dashboard-action-btn primary" to="/billsplit">
          <ReceiptLongRounded />
          BillSplit
        </Link>

      </div>
    </header>
  );
}

export default DashboardHeader;
