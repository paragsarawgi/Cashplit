import { Link } from "react-router";
import useAuth from "../../hooks/useAuth";
import "./TripSplit.css";

function TripSplit() {
  const { user, isLoading } = useAuth();

  return (
    <>
      <main className="trip-split-placeholder">
        <section className="trip-split-placeholder__card">
          <p className="trip-split-eyebrow">TripSplit</p>
          {isLoading ? (
            <h1>Checking your account...</h1>
          ) : user ? (
            <>
              <h1>TripSplit is coming next.</h1>
              <p>Collaborative trip expense tracking will be available here soon.</p>
            </>
          ) : (
            <>
              <h1>Plan trips with clear expenses.</h1>
              <p>TripSplit is for account-based collaboration. Log in to join or create a trip.</p>
              <div className="trip-split-placeholder__actions">
                <Link to="/login" className="btn btn-primary">Log in</Link>
                <Link to="/signup" className="btn btn-secondary">Create an account</Link>
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}

export default TripSplit;