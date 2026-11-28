
import { NavLink, useNavigate } from "react-router";
import { useState } from "react";
import DashboardRounded from "@mui/icons-material/DashboardRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import LoginRounded from "@mui/icons-material/LoginRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import useAuth from "../../hooks/useAuth";
import logo from "../../assets/logo1.png";
import "./DashboardSidebar.css";

function DashboardSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setLogoutError("");
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navigationLinks = [
    { to: "/dashboard", label: "Dashboard", Icon: DashboardRounded, end: true },
    { to: "/groupsplit", label: "GroupSplit", Icon: GroupsRounded },
    { to: "/tripsplit", label: "TripSplit", Icon: FlightTakeoffRounded },
    { to: "/billsplit", label: "BillSplit", Icon: ReceiptLongRounded },
  ];

  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-brand-container">
        <NavLink to="/" className="sidebar-brand">
          <img src={logo} alt="" className="sidebar-brand__logo" />
          <h2>Cashplit</h2>
        </NavLink>
      </div>

      <nav className="sidebar-navigation">
        {navigationLinks.map(({ to, label, Icon, end }) => (
          <NavLink
            to={to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            end={end}
            key={to}
            title={label}
          >
            <Icon
              className="sidebar-icon"
              sx={{ fontSize: 22 }}
              aria-hidden="true"
            />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {user ? (
          <>
            <button
              className="sidebar-link sidebar-logout"
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              title="Log Out"
            >
              <LogoutRounded
                className="sidebar-icon"
                sx={{ fontSize: 20 }}
                aria-hidden="true"
              />
              <span>{isLoggingOut ? "Logging out..." : "Log Out"}</span>
            </button>
            {logoutError && (
              <p className="sidebar-error" role="alert">
                {logoutError}
              </p>
            )}
          </>
        ) : (
          <NavLink className="sidebar-link" to="/login" title="Log In">
            <LoginRounded
              className="sidebar-icon"
              sx={{ fontSize: 20 }}
              aria-hidden="true"
            />
            <span>Log In</span>
          </NavLink>
        )}
      </div>
    </aside>
  );
}

export default DashboardSidebar;
