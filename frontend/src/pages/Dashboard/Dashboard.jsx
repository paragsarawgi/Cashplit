import DashboardHeader from "../../components/layouts/DashboardHeader";
import DashboardOverview from "../../components/layouts/DashboardOverview";
function Dashboard() {
  return (
    <section className="dashboard-page">
      <DashboardHeader />
      <DashboardOverview />
    </section>
  );
}

export default Dashboard;