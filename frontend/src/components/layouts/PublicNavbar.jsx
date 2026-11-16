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
      <nav className="public-navbar container">
        <Logo />

        {/* Mobile menu button */}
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

        {/* Navigation menu */}
        <div
          id="public-nav-menu"
          className={`public-nav-menu ${isMenuOpen ? "is-open" : ""}`}
          onClick={() => setIsMenuOpen(false)}
        >
          <div className="nav-links">
            <NavLink to="/" className="nav-link">Home</NavLink>
            <NavLink to="/billsplit" className="nav-link">BillSplit</NavLink>
            <NavLink to="/groupsplit" className="nav-link">GroupSplit</NavLink>
            <NavLink to="/tripsplit" className="nav-link">TripSplit</NavLink>
            <NavLink to="/about" className="nav-link">About</NavLink>
          </div>

          <div className="nav-actions">
            {!isLoading && (
              user ? (
                <>
                  <NavLink to="/dashboard" className="login-link">
                    Dashboard
                  </NavLink>

                  <Button onClick={handleLogout}>
                    Log Out
                  </Button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className="login-link">
                    Log In
                  </NavLink>

                  <Button href="/signup">
                    Get Started
                  </Button>
                </>
              )
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default PublicNavbar;
