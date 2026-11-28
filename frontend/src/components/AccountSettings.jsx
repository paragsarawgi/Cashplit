import { useState, useCallback, useEffect } from "react";
import SettingsRounded from "@mui/icons-material/SettingsRounded";
import DeleteForeverRounded from "@mui/icons-material/DeleteForeverRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import PersonRounded from "@mui/icons-material/PersonRounded";
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import useAuth from "../hooks/useAuth";
import API_BASE_URL from "../config/api";
import "./AccountSettings.css";

function AccountSettings() {
  const { setUser } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const openSettings = useCallback(() => {
    setSettingsOpen(true);
    setConfirmOpen(false);
    setPassword("");
    setError("");
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    setConfirmOpen(false);
    setPassword("");
    setError("");
    setShowPassword(false);
  }, []);

  const openConfirm = useCallback(() => {
    setConfirmOpen(true);
    setPassword("");
    setError("");
    setShowPassword(false);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmOpen(false);
    setPassword("");
    setError("");
    setShowPassword(false);
  }, []);

  useEffect(() => {
    if (!settingsOpen && !confirmOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !isDeleting) {
        if (confirmOpen) {
          closeConfirm();
        } else {
          closeSettings();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen, confirmOpen, isDeleting, closeConfirm, closeSettings]);

  const handleDelete = useCallback(async () => {
    if (!password.trim()) {
      setError("Please enter your password");
      return;
    }
    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/account`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete account");
      }

      // Clear frontend state and redirect
      setUser(null);
      window.location.href = "/";
    } catch (err) {
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }, [password, setUser]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !isDeleting && password.trim()) {
        handleDelete();
      }
    },
    [handleDelete, isDeleting, password],
  );

  return (
    <>
      <button
        className="account-settings-trigger"
        onClick={openSettings}
        aria-label="Account Settings"
        title="Account Settings"
        type="button"
      >
        <SettingsRounded />
      </button>

      {/* Settings Modal */}
      {settingsOpen && !confirmOpen && (
        <div className="modal-overlay" onClick={closeSettings} role="presentation">
          <div
            className="modal-container settings-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <div className="modal-header">
              <h2 id="settings-title">Account Settings</h2>
              <button
                className="modal-close"
                onClick={closeSettings}
                aria-label="Close"
                type="button"
              >
                <CloseRounded />
              </button>
            </div>

            <div className="modal-body">
              <div className="settings-section">
                <div className="settings-section-header">
                  <PersonRounded className="settings-section-icon" />
                  <h3>Profile Management</h3>
                </div>

                <div className="settings-delete-option">
                  <div className="settings-delete-info">
                    <div className="settings-delete-label">
                      <DeleteForeverRounded className="settings-delete-icon" />
                      <span>Delete Account</span>
                    </div>
                    <p className="settings-delete-description">
                      Permanently delete your Cashplit account and associated
                      data.
                    </p>
                  </div>
                  <button
                    className="settings-delete-btn"
                    onClick={openConfirm}
                    type="button"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="modal-overlay" onClick={closeConfirm} role="presentation">
          <div
            className="modal-container confirm-modal"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-warning"
          >
            <div className="modal-header modal-header--danger">
              <div className="modal-header-content">
                <WarningAmberRounded className="confirm-warning-icon" />
                <h2 id="confirm-title">Delete Account</h2>
              </div>
              <button
                className="modal-close"
                onClick={closeConfirm}
                aria-label="Close"
                type="button"
              >
                <CloseRounded />
              </button>
            </div>

            <div className="modal-body">
              <p className="confirm-warning" id="confirm-warning">
                This action is <strong>permanent and cannot be undone</strong>.
                All your groups, trips, expenses, settlements, and saved
                BillSplits will be deleted. Enter your password to confirm.
              </p>

              <div className="confirm-password-field">
                <label htmlFor="delete-password" className="confirm-label">
                  Password
                </label>
                <div className="confirm-input-wrapper">
                  <input
                    id="delete-password"
                    type={showPassword ? "text" : "password"}
                    className="confirm-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={isDeleting}
                  />
                  <button
                    className="confirm-toggle-password"
                    onClick={() => setShowPassword((prev) => !prev)}
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <VisibilityOffRounded />
                    ) : (
                      <VisibilityRounded />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="confirm-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="modal-btn modal-btn--cancel"
                onClick={closeConfirm}
                disabled={isDeleting}
                type="button"
              >
                Cancel
              </button>
              <button
                className="modal-btn modal-btn--delete"
                onClick={handleDelete}
                disabled={isDeleting || !password.trim()}
                type="button"
              >
                {isDeleting ? "Deleting..." : "Delete Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AccountSettings;
