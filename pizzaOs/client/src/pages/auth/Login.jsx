
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Pizza,
  LockKeyhole,
  Mail,
  Store,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login, loading, isAuthenticated } = useAuth();

  const [formData, setFormData] = useState({
    restaurantSlug: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (
      !formData.restaurantSlug.trim() ||
      !formData.email.trim() ||
      !formData.password
    ) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setSubmitting(true);

      await login({
        restaurantSlug: formData.restaurantSlug.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to login. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="login-loading">
        <LoaderCircle className="spin" size={28} />
        <p>Checking your session...</p>
      </div>
    );
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel">
        <div className="brand-logo">
          <div className="brand-icon">
            <Pizza size={27} />
          </div>
          <span>PizzaOS</span>
        </div>

        <div className="brand-content">
          <span className="brand-tagline">
            RESTAURANT MANAGEMENT, SIMPLIFIED
          </span>

          <h1>
            Run your pizza
            <br />
            business <span>smarter.</span>
          </h1>

          <p>
            Manage orders, kitchen operations, inventory
            and your restaurant from one powerful dashboard.
          </p>

          <div className="brand-decoration">
            <Pizza size={145} strokeWidth={0.8} />
          </div>
        </div>

        <div className="brand-footer">
          © {new Date().getFullYear()} PizzaOS. All rights reserved.
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-wrapper">
          <div className="mobile-brand">
            <div className="brand-icon">
              <Pizza size={25} />
            </div>
            <span>PizzaOS</span>
          </div>

          <div className="login-heading">
            <span className="welcome-label">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>
              Enter your restaurant and account details to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="restaurantSlug">
                Restaurant ID
              </label>

              <div className="input-wrapper">
                <Store size={18} />

                <input
                  id="restaurantSlug"
                  name="restaurantSlug"
                  type="text"
                  placeholder="e.g. pizzaos-varanasi"
                  value={formData.restaurantSlug}
                  onChange={handleChange}
                  autoComplete="organization"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">Email address</label>

              <div className="input-wrapper">
                <Mail size={18} />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="input-wrapper">
                <LockKeyhole size={18} />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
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
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <LoaderCircle size={19} className="spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          <div className="login-security">
            <LockKeyhole size={15} />
            <span>Your connection is securely authenticated.</span>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Login;
