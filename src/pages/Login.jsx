import { useState } from "react";
import { LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";

import { useAuth } from "../context/useAuth";
import { useNavigate } from "react-router-dom";
import "../styles/login.css";

function Login() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
const navigate = useNavigate();
  const handleSubmit = async (e) => {
  e.preventDefault();

  setError("");
  setSubmitting(true);

  try {
    await login(email.trim(), password);

    console.log("Login successful");

    navigate("/dashboard", { replace: true });

  } catch (error) {
    console.error("Login failed:", error);
    setError(error.message || "Something went wrong.");
  } finally {
    setSubmitting(false);
  }
};
  

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-logo">
          <LockKeyhole size={28} />
        </div>

        <h1>Welcome Back</h1>

        <p className="login-subtitle">
          Sign in to manage your KeyDEST platform.
        </p>

        <form onSubmit={handleSubmit}>

          <div className="login-field">
            <label>Email Address</label>

            <div className="login-input-wrapper">
              <Mail size={18} />

              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
          </div>

          <div className="login-field">
            <label>Password</label>

            <div className="login-input-wrapper">
              <LockKeyhole size={18} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={submitting}
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>

        </form>

        <p className="login-footer">
          KeyDEST Admin Panel
        </p>

      </div>
    </div>
  );
}

export default Login;