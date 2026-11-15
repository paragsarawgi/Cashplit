
import { useState } from "react";
import Logo from "../common/Logo";
import Button from "../common/Button";
import "./PublicNavbar.css";

const PublicNavbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="public-header">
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
            <a href="/" className="nav-link active">Home</a>
            <a href="/billsplit" className="nav-link">BillSplit</a>
            <a href="/groupsplit" className="nav-link">GroupSplit</a>
            <a href="/tripsplit" className="nav-link">TripSplit</a>
            <a href="/about" className="nav-link">About</a>
          </div>

          <div className="nav-actions">
            <a href="/login" className="login-link">Log In</a>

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
