import Button from "../common/Button";
import "./Hero.css";

const Hero = () => {
  return (
    <section className="hero">
      <div className="hero-content">
        <h1 className="hero-title">
          Splitting expenses,
          <span> minus the awkwardness.</span>
        </h1>

        <p className="hero-description">
          Share expenses, track balances, and settle up
          with friends. Whether it's a quick bill, a group
          outing, or a trip together, Cashplit keeps
          everything simple.
        </p>

        <div className="hero-actions">
          <Button href="/billsplit">
            Try BillSplit
          </Button>

          <Button href="#features" variant="secondary">
            Explore Features
          </Button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
