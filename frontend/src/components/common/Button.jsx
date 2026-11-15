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

  if (href) {
    return (
      <a href={href} className={buttonClasses} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={buttonClasses} {...props}>
      {children}
    </button>
  );
};

export default Button;
