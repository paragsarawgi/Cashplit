import Button from "../common/Button";
import "./LandingCTA.css";

const LandingCTA = () => {
  return (
    <section className="landing-cta">
      <div className="landing-cta__content container">
        <h2 className="landing-cta__title">
          Ready to take the hassle out of shared expenses?
        </h2>

        <p className="landing-cta__description">
          Join thousands of roommates, travel crews, and dinner groups
          keeping finances square without the awkward reminders.
        </p>

        <div className="landing-cta__actions">
          <Button
            href="/signup"
            className="landing-cta__button landing-cta__button--light"
          >
            Create Free Account
          </Button>
          <Button
            href="/billsplit"
            variant="secondary"
            className="landing-cta__button landing-cta__button--muted"
          >
            Try Instant BillSplit
          </Button>
        </div>
      </div>
    </section>
  );
};

export default LandingCTA;
