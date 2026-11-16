import { NavLink, useNavigate } from "react-router";
import DashboardRounded from "@mui/icons-material/DashboardRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import useAuth from "../../hooks/useAuth";
import "./DashboardSidebar.css";

function DashboardSidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };
  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-brand">
        <h2>Cashplit</h2>
      </div>
      <nav className="sidebar-navigation">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? "active" : ""}`
          }
          end
        >
          <DashboardRounded
            className="sidebar-icon"
            sx={{ fontSize: 22 }}
            aria-hidden="true"
          />
          Dashboard
        </NavLink>
      </nav>
      <div className="sidebar-bottom">
        <button
          className="sidebar-link sidebar-logout"
          onClick={handleLogout}
        >
          <LogoutRounded
            className="sidebar-icon"
            sx={{ fontSize: 20 }}
            aria-hidden="true"
          />
          Log Out
        </button>
      </div>
    </aside>
  );
}

export default DashboardSidebar;
