
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import useAuth from "../hooks/useAuth";
import API_BASE_URL from "../config/api.js";
import Button from "../components/common/Button";
import PublicNavbar from "../components/layouts/PublicNavbar";
import "./Auth.css";

function SignUp() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverMessage, setServerMessage] = useState("");
  const [serverError, setServerError] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });
  const [visiblePasswords, setVisiblePasswords] = useState({
    password: false,
    confirmPassword: false,
  });
  const [errors, setErrors] = useState({});

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setServerMessage("");
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!formData.username.trim()) {
      nextErrors.username = "Choose a username.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!formData.password) {
      nextErrors.password = "Create a password.";
    } else if (formData.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = "Confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!formData.termsAccepted) {
      nextErrors.termsAccepted = "Accept the terms to continue.";
    }

    setErrors(nextErrors);
    setServerMessage("");
    setServerError("");
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username.trim(),
          email: formData.email.trim(),
          password: formData.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Account creation failed.");
      }
      // Sign in immediately after registration so the original invitation
      // can be completed using the authenticated session.
      const loginResponse = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: formData.email.trim(),
          password: formData.password,
        }),
      });

      const loginText = await loginResponse.text();
      let loginData = {};
      try {
        loginData = loginText ? JSON.parse(loginText) : {};
      } catch {
        loginData = {};
      }

      if (!loginResponse.ok || !loginData.user) {
        throw new Error(
          loginData.message ||
            "Your account was created, but automatic login failed. Please log in."
        );
      }

      setUser(loginData.user);

      const params = new URLSearchParams(location.search);
      const returnTo = params.get("returnTo") || params.get("next");
      const safeReturnTo =
        returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
          ? returnTo
          : "/dashboard";

      navigate(safeReturnTo, { replace: true });
    } catch (error) {
      setServerError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePassword = (field) => {
    setVisiblePasswords((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  return (
    <div className="auth-layout">
      <PublicNavbar />
      <main className="auth-page">
        <div className="auth-shell">
          <section className="auth-form-panel" aria-labelledby="signup-heading">
            <div className="auth-form-content">
              <h1 id="signup-heading" className="auth-heading">
                Create an account
              </h1>
              <p className="auth-description">
                Start splitting expenses clearly with everyone in your group.
              </p>
              <form
                className="auth-form auth-form--signup"
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="auth-field">
                  <label className="auth-label" htmlFor="signup-username">
                    Username
                  </label>
                  <input
                    id="signup-username"
                    className="auth-input"
                    name="username"
                    type="text"
                    value={formData.username}
                    onChange={updateField}
                    placeholder="Choose a username"
                    autoComplete="username"
                    aria-invalid={Boolean(errors.username)}
                    aria-describedby={errors.username ? "signup-username-error" : undefined}
                  />
                  {errors.username && (
                    <p id="signup-username-error" className="auth-error">
                      {errors.username}
                    </p>
                  )}
                </div>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="signup-email">
                    Email
                  </label>
                  <input
                    id="signup-email"
                    className="auth-input"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "signup-email-error" : undefined}
                  />
                  {errors.email && (
                    <p id="signup-email-error" className="auth-error">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="signup-password">
                    Password
                  </label>
                  <div className="auth-password-wrapper">
                    <input
                      id="signup-password"
                      className="auth-input"
                      name="password"
                      type={visiblePasswords.password ? "text" : "password"}
                      value={formData.password}
                      onChange={updateField}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "signup-password-error" : undefined}
                    />
                    <button
                      className="auth-password-toggle"
                      type="button"
                      onClick={() => togglePassword("password")}
                      aria-label={visiblePasswords.password ? "Hide password" : "Show password"}
                    >
                      {visiblePasswords.password ? "Hide" : "Show"}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="signup-password-error" className="auth-error">
                      {errors.password}
                    </p>
                  )}
                </div>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="signup-confirm-password">
                    Confirm password
                  </label>
                  <div className="auth-password-wrapper">
                    <input
                      id="signup-confirm-password"
                      className="auth-input"
                      name="confirmPassword"
                      type={visiblePasswords.confirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={updateField}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={
                        errors.confirmPassword ? "signup-confirm-password-error" : undefined
                      }
                    />
                    <button
                      className="auth-password-toggle"
                      type="button"
                      onClick={() => togglePassword("confirmPassword")}
                      aria-label={
                        visiblePasswords.confirmPassword
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                    >
                      {visiblePasswords.confirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p id="signup-confirm-password-error" className="auth-error">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
                <div className="auth-terms">
                  <label className="auth-checkbox">
                    <input
                      name="termsAccepted"
                      type="checkbox"
                      checked={formData.termsAccepted}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.termsAccepted)}
                    />
                    I agree to the Terms and Conditions.
                  </label>
                  {errors.termsAccepted && (
                    <p className="auth-error">{errors.termsAccepted}</p>
                  )}
                </div>
                <Button
                  className="auth-submit"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Creating account..." : "Create account"}
                </Button>
                {serverMessage && (
                  <p className="auth-feedback" role="status">
                    {serverMessage}
                  </p>
                )}
                {serverError && (
                  <p className="auth-error" role="alert">
                    {serverError}
                  </p>
                )}
              </form>
              <p className="auth-switch">
                Already have an account?{" "}
                <Link className="auth-link" to={`/login${location.search}`}>
                  Log in
                </Link>
              </p>
            </div>
          </section>
          <aside className="auth-promo" aria-label="About Cashplit" />
        </div>
      </main>
    </div>
  );
}

export default SignUp;
