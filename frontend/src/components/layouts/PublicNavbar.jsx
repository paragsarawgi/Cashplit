
import Logo from "../common/Logo";
import Button from "../common/Button";
import { NavLink, useNavigate } from "react-router";
import useAuth from "../../hooks/useAuth";
import "./PublicNavbar.css";

const PublicNavbar = ({ overlay = false }) => {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className={`public-header${overlay ? " public-header--overlay" : ""}`}>
      <div className="public-navbar container">
        <div className="public-navbar-logo">
          <Logo className="logo" />
        </div>

        <nav className="public-nav-menu" aria-label="Main navigation">
          <NavLink to="/" className="nav-link">
            Home
          </NavLink>

          <NavLink to="/groupsplit" className="nav-link">
            GroupSplit
          </NavLink>

          {!isLoading && (
            user ? (
              <>
                <NavLink to="/dashboard" className="nav-link">
                  Dashboard
                </NavLink>
                <button
                  type="button"
                  className="nav-link logout-link"
                  onClick={handleLogout}
                >
                  Log Out
                </button>
              </>
            ) : (
              <NavLink to="/login" className="nav-link">
                Log In
              </NavLink>
            )
          )}
        </nav>

        {!isLoading && !user && (
          <div className="nav-cta">
            <Button href="/signup">Get Started</Button>
          </div>
        )}
      </div>
    </header>
  );
};

export default PublicNavbar;
