import { Link } from "react-router";
import "./Button.css";

const Button = ({
  children,
  variant = "primary",
  href,
  className = "",
  type = "button",
  ...props
}) => {
  const buttonClasses = `btn btn-${variant} ${className}`;

  // Internal application navigation
  if (href?.startsWith("/") && !href.startsWith("//")) {
    return (
      <Link to={href} className={buttonClasses} {...props}>
        {children}
      </Link>
    );
  }

  // External links
  if (href) {
    return (
      <a href={href} className={buttonClasses} {...props}>
        {children}
      </a>
    );
  }

  // Regular buttons
  return (
    <button type={type} className={buttonClasses} {...props}>
      {children}
    </button>
  );
};

export default Button;
