import "./Logo.css";

const Logo = () => {
  return (
    <a href="/" className="logo" aria-label="Cashplit home">
      <span className="logo-mark" aria-hidden="true">
        C
      </span>

      <span className="logo-text">
        Cashplit
      </span>
    </a>
  );
};

export default Logo;
