import Logo from "../common/Logo";
import Button from "../common/Button";
import { NavLink, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import useAuth from "../../hooks/useAuth";
import "./PublicNavbar.css";

const PublicNavbar = ({ overlay = false }) => {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
          <NavLink to="/billsplit" className="nav-link">
            BillSplit
          </NavLink>

          <NavLink to="/groupsplit" className="nav-link">
            GroupSplit
          </NavLink>

          {!isLoading && user && (
            <NavLink to="/dashboard" className="nav-link">
              Dashboard
            </NavLink>
          )}
        </nav>

        {!isLoading && (
          <div className="nav-cta">
            {user && !isMobile ? (
              <Button onClick={handleLogout}>Log Out</Button>
            ) : !user ? (
              <Button href="/login">Login</Button>
            ) : null}
          </div>
        )}
      </div>
    </header>
  );
};

export default PublicNavbar;
