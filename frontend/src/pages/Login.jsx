
import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router";
import API_BASE_URL from "../config/api.js";
import useAuth from "../hooks/useAuth";
import useButtonFeedback from "../hooks/useButtonFeedback";
import Button from "../components/common/Button";
import PublicNavbar from "../components/layouts/PublicNavbar";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import "./Auth.css";

function Login() {
  const { setUser } = useAuth();
  const { feedback, isProcessing, run } = useButtonFeedback();
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!formData.identifier.trim()) {
      nextErrors.identifier = "Enter your email or username.";
    }
    if (!formData.password) {
      nextErrors.password = "Enter your password.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await run(async () => {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: formData.identifier.trim(),
          password: formData.password,
          rememberMe: formData.rememberMe,
        }),
      });
      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }
      if (!response.ok) {
        throw new Error(data.message || "Invalid username or password.");
      }
      setUser(data.user);
      const params = new URLSearchParams(location.search);
      const returnTo = params.get("returnTo") || params.get("next");
      const safeReturnTo =
        returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
          ? returnTo
          : "/dashboard";

      navigate(safeReturnTo, { replace: true });
    });
  };

  return (
    <div className="auth-layout">
      <PublicNavbar />
      <main className="auth-page">
        <div className="auth-shell">
          <section className="auth-form-panel" aria-labelledby="login-heading">
            <div className="auth-form-content">
              <h1 id="login-heading" className="auth-heading">
                Welcome back
              </h1>
              <p className="auth-description">
                Log in and start managing your shared expenses with ease.
              </p>
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="login-identifier">
                    Email or username
                  </label>
                  <input
                    id="login-identifier"
                    className="auth-input"
                    name="identifier"
                    type="text"
                    value={formData.identifier}
                    onChange={updateField}
                    placeholder="you@example.com"
                    autoComplete="username"
                    aria-invalid={Boolean(errors.identifier)}
                    aria-describedby={errors.identifier ? "login-identifier-error" : undefined}
                  />
                  {errors.identifier && (
                    <p id="login-identifier-error" className="auth-error">
                      {errors.identifier}
                    </p>
                  )}
                </div>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="login-password">
                    Password
                  </label>
                  <div className="auth-password-wrapper">
                    <input
                      id="login-password"
                      className="auth-input"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={updateField}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "login-password-error" : undefined}
                    />
                    <button
                      className="auth-password-toggle"
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="login-password-error" className="auth-error">
                      {errors.password}
                    </p>
                  )}
                </div>
                <div className="auth-form-row">
                  <label className="auth-checkbox">
                    <input
                      name="rememberMe"
                      type="checkbox"
                      checked={formData.rememberMe}
                      onChange={updateField}
                    />
                    Remember me
                  </label>
                  <a className="auth-link" href="#forgot-password">
                    Forgot password?
                  </a>
                </div>
                <Button
                  className="auth-submit"
                  type="submit"
                  disabled={isProcessing}
                >
                  {feedback ? (
                    <>
                      {feedback.type === "error" ? (
                        <CloseRounded />
                      ) : (
                        <CheckCircleRounded />
                      )}
                      {feedback.message}
                    </>
                  ) : isProcessing ? (
                    "Logging in..."
                  ) : (
                    "Log in"
                  )}
                </Button>
              </form>
              <p className="auth-switch">
                Don&apos;t have an account?{" "}
                <Link className="auth-link" to={`/signup${location.search}`}>
                  Create one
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

export default Login;
