import { useState } from "react";
import Logo from "../common/Logo";
import Button from "../common/Button";
import { NavLink } from "react-router";
import "./PublicNavbar.css";

const PublicNavbar = ({ overlay = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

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
            <NavLink to="/login" className="login-link">Log In</NavLink>

            <Button href="/signup">
              Get Started
            </Button>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default PublicNavbar;
