import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API } from "../context/AuthContext";
import "./Auth.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState("email"); // email | otp | reset | done
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const sendOtp = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || "Check your email for OTP.");
      if (data.demoOtp) setDemoOtp(data.demoOtp);
      setStep("otp");
    } catch {
      setError("Failed to send OTP. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Invalid OTP."); return; }
      setStep("reset");
    } catch {
      setError("Verification failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    if (newPassword.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Reset failed."); return; }
      setStep("done");
      setTimeout(() => navigate("/login"), 2500);
    } catch {
      setError("Reset failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🧠 MindCare AI</div>
        <h1>Reset Password</h1>

        {step === "email" && (
          <>
            <p className="auth-sub">Enter your email to receive a one-time password.</p>
            {error && <p className="auth-error">{error}</p>}
            <form onSubmit={sendOtp}>
              <label>Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </label>
              <button type="submit" disabled={loading}>{loading ? "Sending…" : "Send OTP"}</button>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <p className="auth-sub">{message}</p>
            {demoOtp && (
              <div className="demo-otp-box">
                Demo OTP (no email configured): <strong>{demoOtp}</strong>
              </div>
            )}
            {error && <p className="auth-error">{error}</p>}
            <form onSubmit={verifyOtp}>
              <label>6-digit OTP
                <input type="text" value={otp} onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter OTP" maxLength={6} inputMode="numeric" required />
              </label>
              <button type="submit" disabled={loading}>{loading ? "Verifying…" : "Verify OTP"}</button>
            </form>
            <button type="button" className="resend-btn" onClick={() => setStep("email")}>← Change email</button>
          </>
        )}

        {step === "reset" && (
          <>
            <p className="auth-sub">OTP verified. Set your new password.</p>
            {error && <p className="auth-error">{error}</p>}
            <form onSubmit={resetPassword}>
              <label>New Password
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  required minLength={6} autoComplete="new-password" />
              </label>
              <label>Confirm Password
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  required minLength={6} autoComplete="new-password" />
              </label>
              <button type="submit" disabled={loading}>{loading ? "Resetting…" : "Reset Password"}</button>
            </form>
          </>
        )}

        {step === "done" && (
          <div className="success-box">
            <span className="success-icon">✅</span>
            <p>Password reset successfully! Redirecting to login…</p>
          </div>
        )}

        <p className="auth-switch"><Link to="/login">← Back to Login</Link></p>
      </div>
    </div>
  );
}
