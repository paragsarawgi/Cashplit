import PublicNavbar from "../../components/layouts/PublicNavbar";
import Hero from "../../components/layouts/Hero";
import LandingServices from "../../components/layouts/LandingServices";
import LandingCTA from "../../components/layouts/LandingCTA";
import Footer from "../../components/layouts/Footer";
import billImage from "../../assets/bill.png";
import groupImage from "../../assets/group.png";
import tripImage from "../../assets/trip.png";

const services = [
  {
    title: "Paid by many, managed by one.",
    description:
      "Keep group expenses organised. Track who paid, who shares each expense, and who owes what, all from one place.",
    features: [
      "Add participants using just their names.",
      "Track expenses and individual balances.",
      "Try for free, you'll love it!",
    ],
    imageAlt: "GroupSplit shared expenses illustration",
    ctaText: "Explore GroupSplit",
    ctaLink: "/groupsplit",
    reverse: true,
    image: groupImage
  },
  {
    title: "GroupSplit with Collaborations.",
    description:
      "Manage complex shared expenses collaboratively. Invite your friends, record expenses and keep everyone's balances organised.",
    features: [
      "Create trips and invite members.",
      "Collaboratively track expenses and balances.",
      "Multiple people and multiple days."
    ],
    imageAlt: "TripSplit expenses illustration",
    ctaText: "Discover TripSplit",
    ctaLink: "/tripsplit",
    reverse: false,
    image: tripImage
  },
  {
    title: "Split bills easily.",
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
    reverse: true,
    image: billImage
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
          {...service}
        />
      ))}

      <LandingCTA />
      <Footer />
    </div>
  );
}

export default Home;