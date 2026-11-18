import { Link } from "react-router";
import heroImage from "../../assets/herobg.png";
import "./NotFound.css";

function NotFound() {
  return (
    <main
      className="not-found"
      // style={{ backgroundImage: `url(${heroImage})` }}
    >
      <div className="not-found-content">
        <h1 className="not-found-code">404</h1>

        <h2 className="not-found-title">NOT FOUND</h2>

        <p className="not-found-description">
          Oops! The page you're looking for doesn't exist
          or may have been moved.
        </p>

        <Link to="/" className="not-found-button">
          Go to Home
        </Link>
      </div>
    </main>
  );
}

export default NotFound;
