import Button from "../common/Button";
import "./LandingServices.css";

const LandingServices = ({
  title,
  description,
  features,
  image,
  imageAlt,
  ctaText,
  ctaLink,
  reverse = false,
}) => {
  return (
    <section id="features" className={`landing-service${reverse ? " landing-service--reverse" : ""}`}>
      <div className="landing-service__inner container">
        <div className="landing-service__content">
          <h2 className="landing-service__title">{title}</h2>
          <p className="landing-service__description">{description}</p>

          <ul className="landing-service__features">
            {features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>

          <div className="landing-service__action">
            <Button href={ctaLink}>{ctaText}</Button>
          </div>
        </div>

        <div className="landing-service__visual">
          <div className="landing-service__visual-card">
            <img src={image} alt={imageAlt} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default LandingServices;