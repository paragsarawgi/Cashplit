
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import "./DashboardOverview.css";

function DashboardOverview() {
  return (
    <div className="dashboard-overview">
      <section className="overview-card">
        <div className="overview-card-header">
          <div>
            <h2>Your GroupSplits</h2>
            <p>Manage your groups and shared expenses.</p>
          </div>

          <GroupsRounded className="overview-icon" />
        </div>

        <div className="overview-empty-state">
          <GroupsRounded className="empty-state-icon" />
          <h3>No groups yet</h3>
          <p>
            Create your first GroupSplit to start tracking
            shared expenses.
          </p>
        </div>
      </section>

      <section className="overview-card">
        <div className="overview-card-header">
          <div>
            <h2>Your TripSplits</h2>
            <p>Manage trips and collaborate on expenses.</p>
          </div>

          <FlightTakeoffRounded className="overview-icon" />
        </div>

        <div className="overview-empty-state">
          <FlightTakeoffRounded className="empty-state-icon" />
          <h3>No trips yet</h3>
          <p>
            Create a TripSplit or join an existing trip
            to see it here.
          </p>
        </div>
      </section>
    </div>
  );
}

export default DashboardOverview;
