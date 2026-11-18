import { useState } from "react";
import Logo from "../common/Logo";
import Button from "../common/Button";
import { NavLink, useNavigate } from "react-router";
import useAuth from "../../hooks/useAuth";
import "./PublicNavbar.css";

const PublicNavbar = ({ overlay = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      setIsMenuOpen(false);
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className={`public-header${overlay ? " public-header--overlay" : ""}`}>
      <div className="public-navbar container">

        <Logo className="logo" />

        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={isMenuOpen}
          aria-controls="public-nav-menu"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div
          id="public-nav-menu"
          className={`public-nav-menu ${isMenuOpen ? "is-open" : ""}`}
          onClick={() => setIsMenuOpen(false)}
        >
          <NavLink to="/" className="nav-link">Home</NavLink>
          <NavLink to="/groupsplit" className="nav-link">GroupSplit</NavLink>

          {!isLoading && (
            user ? (
              <>
                <NavLink to="/dashboard" className="nav-link">
                  Dashboard
                </NavLink>
                <button className="nav-link logout-link" onClick={handleLogout}>
                  Log Out
                </button>
              </>
            ) : (
              <NavLink to="/login" className="nav-link">
                Log In
              </NavLink>
            )
          )}
        </div>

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
