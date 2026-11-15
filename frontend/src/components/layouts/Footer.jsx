import Logo from "../common/Logo";
import "./Footer.css";

const socialLinks = [
  { label: "GitHub", href: "https://github.com/paragsarawgi" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/paragsarawgi" },
];

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner container">
        <div className="site-footer__brand">
          <Logo />
          <p>© 2026 Cashplit. All rights reserved.</p>
        </div>

        <nav className="site-footer__links" aria-label="Social links">
          {socialLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
