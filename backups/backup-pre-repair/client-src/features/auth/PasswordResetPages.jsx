import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import {
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  RefreshCw,
} from "lucide-react";
import { api } from "../../api";

/**
 * Validates a password against AGNI security standards:
 * - 8 to 64 characters
 * - >= 1 uppercase letter
 * - >= 1 lowercase letter
 * - >= 1 number
 * - >= 1 special character
 */
function checkPasswordStrength(pw = "") {
  const hasMinLength = pw.length >= 8 && pw.length <= 64;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);

  const criteriaMet = [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  let strengthLabel = "Weak";
  let strengthPercent = 20;
  let strengthColor = "#ef4444";

  if (criteriaMet >= 5) {
    strengthLabel = "Strong";
    strengthPercent = 100;
    strengthColor = "#10b981";
  } else if (criteriaMet >= 3) {
    strengthLabel = "Moderate";
    strengthPercent = 60;
    strengthColor = "#f59e0b";
  }

  return {
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    criteriaMet,
    isComplete: criteriaMet === 5,
    strengthLabel,
    strengthPercent,
    strengthColor,
  };
}

/**
 * FORGOT PASSWORD PAGE
 * Requests user's registered email and delivers generic success response
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api("/auth/forgot-password", {
        method: "POST",
        body: { email: cleanEmail },
      });
      setSubmitted(true);
    } catch (err) {
      setErrorMessage(err.message || "Unable to process request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-background password-reset-flow" aria-label="Forgot Password">
      <div className="auth-card glass password-reset-card">
        <div className="auth-brand">
          <img src="/assets/logo.png" alt="AGNI Rural Welfare Society" />
          <h1>AGNI Rural Welfare Society</h1>
          <p>Serving Society with Responsibility</p>
        </div>

        {submitted ? (
          <div className="reset-status-box success-box" role="status" aria-live="polite">
            <div className="status-icon-bubble success-bubble">
              <CheckCircle2 size={36} aria-hidden="true" />
            </div>
            <h2>Reset Link Sent</h2>
            <p className="status-desc">
              If an account is associated with <strong>{email}</strong>, we have sent instructions to reset your password.
              Please check your inbox and spam or junk folder.
            </p>
            <div className="status-info-callout">
              ⏱ <strong>Security Notice:</strong> The link will expire in <strong>20 minutes</strong> and can only be used once.
            </div>
            <div className="status-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setSubmitted(false);
                  setEmail("");
                }}
              >
                Send Another Link
              </button>
              <Link to="/login" className="button primary">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Return to Login</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="reset-form-container">
            <div className="form-header-area">
              <div className="reset-badge-icon">
                <KeyRound size={26} aria-hidden="true" />
              </div>
              <h2>Forgot Password?</h2>
              <p className="muted">
                Enter your registered email address below. We will send you a secure link to create a new password.
              </p>
            </div>

            {errorMessage && (
              <div className="field-error-alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-field-group">
                <label htmlFor="reset-email">Registered Email Address</label>
                <div className="input-with-icon">
                  <Mail size={18} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    id="reset-email"
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    required
                    autoComplete="email"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div className="form-actions vertical">
                <button
                  type="submit"
                  className="button primary reset-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={16} className="spin-animate" aria-hidden="true" />
                      <span>Sending Secure Link...</span>
                    </>
                  ) : (
                    <>
                      <Mail size={16} aria-hidden="true" />
                      <span>Send Reset Link</span>
                    </>
                  )}
                </button>

                <div className="auth-back-link">
                  <Link to="/login" className="back-link-btn">
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back to Login</span>
                  </Link>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * RESET PASSWORD PAGE
 * Verifies the single-use token and accepts a new, validated password
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [resetCompleted, setResetCompleted] = useState(false);

  // Enforce no-referrer policy to safeguard the security token in the URL
  useEffect(() => {
    let meta = document.querySelector('meta[name="referrer"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "referrer";
      meta.content = "no-referrer";
      document.head.appendChild(meta);
    } else {
      meta.content = "no-referrer";
    }
  }, []);

  // Verify the reset token on mount
  useEffect(() => {
    if (!token || token.trim().length < 32) {
      setVerifying(false);
      setTokenValid(false);
      setTokenError("No valid reset token was provided. Please use the complete link sent to your email.");
      return;
    }

    let isMounted = true;
    setVerifying(true);
    api(`/auth/verify-reset-token/${encodeURIComponent(token.trim())}`)
      .then((res) => {
        if (isMounted) {
          if (res?.valid) {
            setTokenValid(true);
          } else {
            setTokenValid(false);
            setTokenError(res?.message || "This password reset link is invalid, expired, or has already been used.");
          }
          setVerifying(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setTokenValid(false);
          setTokenError(err.message || "This password reset link is invalid, expired, or has already been used.");
          setVerifying(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  const strength = useMemo(() => checkPasswordStrength(newPassword), [newPassword]);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!strength.isComplete) {
      setSubmitError("Please ensure your new password satisfies all security requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setSubmitError("The two passwords do not match. Please verify both fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: {
          token: token.trim(),
          password: newPassword,
          confirmPassword,
        },
      });
      setResetCompleted(true);
    } catch (err) {
      setSubmitError(err.message || "Failed to reset password. Please request a new reset link.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-background password-reset-flow" aria-label="Reset Password">
      <div className="auth-card glass password-reset-card">
        <div className="auth-brand">
          <img src="/assets/logo.png" alt="AGNI Rural Welfare Society" />
          <h1>AGNI Rural Welfare Society</h1>
          <p>Serving Society with Responsibility</p>
        </div>

        {verifying ? (
          <div className="reset-status-box loading-box" role="status">
            <RefreshCw size={36} className="spin-animate status-icon-spin" aria-hidden="true" />
            <h2>Verifying Reset Link</h2>
            <p className="muted">Validating your security token with AGNI servers...</p>
          </div>
        ) : !tokenValid ? (
          <div className="reset-status-box error-box" role="alert">
            <div className="status-icon-bubble error-bubble">
              <AlertCircle size={36} aria-hidden="true" />
            </div>
            <h2>Invalid or Expired Link</h2>
            <p className="status-desc">
              {tokenError || "This password reset link is invalid, has expired, or has already been used."}
            </p>
            <div className="status-actions">
              <Link to="/forgot-password" className="button primary">
                <RefreshCw size={16} aria-hidden="true" />
                <span>Request New Reset Link</span>
              </Link>
              <Link to="/login" className="button secondary">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Return to Login</span>
              </Link>
            </div>
          </div>
        ) : resetCompleted ? (
          <div className="reset-status-box success-box" role="status" aria-live="polite">
            <div className="status-icon-bubble success-bubble">
              <ShieldCheck size={40} aria-hidden="true" />
            </div>
            <h2>Password Reset Successful!</h2>
            <p className="status-desc">
              Your account password has been updated securely. You can now sign in using your new password.
            </p>
            <div className="status-actions">
              <Link to="/login" className="button primary">
                <ArrowRight size={16} aria-hidden="true" />
                <span>Proceed to Login</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="reset-form-container">
            <div className="form-header-area">
              <div className="reset-badge-icon">
                <Lock size={26} aria-hidden="true" />
              </div>
              <h2>Create New Password</h2>
              <p className="muted">
                Please enter and confirm your new account password below.
              </p>
            </div>

            {submitError && (
              <div className="field-error-alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-field-group">
                <label htmlFor="new-password">New Password</label>
                <div className="input-with-icon">
                  <Lock size={18} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new secure password"
                    required
                    autoComplete="new-password"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Password Strength Meter */}
              {newPassword.length > 0 && (
                <div className="password-strength-widget">
                  <div className="strength-meter-label">
                    <span>Strength:</span>
                    <strong style={{ color: strength.strengthColor }}>{strength.strengthLabel}</strong>
                  </div>
                  <div className="strength-meter-track">
                    <div
                      className="strength-meter-fill"
                      style={{
                        width: `${strength.strengthPercent}%`,
                        backgroundColor: strength.strengthColor,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Requirements Checklist */}
              <ul className="password-requirements-list" aria-label="Password Requirements">
                <li className={strength.hasMinLength ? "met" : "unmet"}>
                  {strength.hasMinLength ? <Check size={13} /> : <X size={13} />}
                  <span>8 to 64 characters in length</span>
                </li>
                <li className={strength.hasUpper ? "met" : "unmet"}>
                  {strength.hasUpper ? <Check size={13} /> : <X size={13} />}
                  <span>At least one uppercase letter (A–Z)</span>
                </li>
                <li className={strength.hasLower ? "met" : "unmet"}>
                  {strength.hasLower ? <Check size={13} /> : <X size={13} />}
                  <span>At least one lowercase letter (a–z)</span>
                </li>
                <li className={strength.hasNumber ? "met" : "unmet"}>
                  {strength.hasNumber ? <Check size={13} /> : <X size={13} />}
                  <span>At least one number (0–9)</span>
                </li>
                <li className={strength.hasSpecial ? "met" : "unmet"}>
                  {strength.hasSpecial ? <Check size={13} /> : <X size={13} />}
                  <span>At least one special character (!@#$%^&* etc.)</span>
                </li>
              </ul>

              <div className="form-field-group" style={{ marginTop: "16px" }}>
                <label htmlFor="confirm-new-password">Confirm New Password</label>
                <div className="input-with-icon">
                  <Lock size={18} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    id="confirm-new-password"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                    autoComplete="new-password"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <p className={`match-feedback ${passwordsMatch ? "match-ok" : "match-fail"}`}>
                    {passwordsMatch ? (
                      <>
                        <Check size={13} /> <span>Passwords match</span>
                      </>
                    ) : (
                      <>
                        <X size={13} /> <span>Passwords do not match</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="form-actions vertical" style={{ marginTop: "24px" }}>
                <button
                  type="submit"
                  className="button primary reset-submit-btn"
                  disabled={isSubmitting || !strength.isComplete || !passwordsMatch}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={16} className="spin-animate" aria-hidden="true" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} aria-hidden="true" />
                      <span>Reset Password</span>
                    </>
                  )}
                </button>

                <div className="auth-back-link">
                  <Link to="/login" className="back-link-btn">
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back to Login</span>
                  </Link>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
