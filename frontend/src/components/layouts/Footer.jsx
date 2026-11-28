
import "./Footer.css";

const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/paragsarawgi/Cashplit",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/paragsarawgi",
  },
];

const Footer = () => {
  return (
    <footer className="site-footer" aria-label="Website footer">
      <div className="site-footer__inner container">
        <div className="site-footer__brand">
          <p>Made with ❤️ by Parag Sarawgi</p>
        </div>
        <nav
          className="site-footer__links"
          aria-label="Social links"
        >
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
