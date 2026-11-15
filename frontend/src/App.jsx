
import Logo from "./components/common/Logo";
import Button from "./components/common/Button";

function App() {
  return (
    <div style={{ padding: "40px", display: "flex", gap: "20px", alignItems: "center" }}>
      <Logo />

      <Button variant="primary">
        Get Started
      </Button>

      <Button variant="secondary">
        Explore Cashplit
      </Button>
    </div>
  );
}

export default App;
