import PublicNavbar from "../../components/layouts/PublicNavbar";
import Hero from "../../components/layouts/Hero";
import LandingServices from "../../components/layouts/LandingServices";
import LandingCTA from "../../components/layouts/LandingCTA";
import Footer from "../../components/layouts/Footer";
import heroImage from "../../assets/hero.png";

const services = [
  {
    title: "Split bills. Not friendships.",
    description:
      "Divide bills quickly and easily. Split equally or customise individual shares without the hassle of registration.",
    features: [
      "Quick and simple bill calculations.",
      "Equal or custom expense splitting.",
      "No account required.",
    ],
    imageAlt: "BillSplit expense calculation illustration",
    ctaText: "Try BillSplit",
    ctaLink: "/billsplit",
    reverse: false,
  },
  {
    title: "Everyone shares. One person manages.",
    description:
      "Keep group expenses organised. Track who paid, who shares each expense, and who owes what, all from one place.",
    features: [
      "Add participants using just their names.",
      "Track expenses and individual balances.",
      "Only the group creator needs a Cashplit account.",
    ],
    imageAlt: "GroupSplit shared expenses illustration",
    ctaText: "Explore GroupSplit",
    ctaLink: "/groupsplit",
    reverse: true,
  },
  {
    title: "Good trips. Clear expenses.",
    description:
      "Manage shared travel expenses collaboratively. Invite your friends, record expenses and keep everyone's balances organised.",
    features: [
      "Create trips and invite members.",
      "Every participant needs a registered account.",
      "Collaboratively track expenses and balances.",
    ],
    imageAlt: "TripSplit travel expenses illustration",
    ctaText: "Discover TripSplit",
    ctaLink: "/tripsplit",
    reverse: false,
  },
];

function Home() {
  return (
    <div>
      <PublicNavbar overlay />
      <Hero />

      {services.map((service) => (
        <LandingServices
          key={service.title}
          image={heroImage}
          {...service}
        />
      ))}

      <LandingCTA />
      <Footer />
    </div>
  );
}

export default Home;