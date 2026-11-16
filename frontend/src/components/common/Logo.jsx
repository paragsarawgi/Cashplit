import "./Logo.css";
import { Link } from "react-router";
import logo from "../../assets/logo2.png";

const Logo = () => {
  return (
    <Link to="/" className="logo" aria-label="Cashplit home">
      <img src={logo} alt="Cashplit" className="logo-image" />
    </Link>
  );
};

export default Logo;
