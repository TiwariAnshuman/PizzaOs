
import { useState, useEffect } from "react";
import {
  useNavigate,
  useLocation,
} from "react-router-dom";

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

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    login,
    loading,
    isAuthenticated,
    sessionError,
  } = useAuth();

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

      const destination =
        location.state?.from?.pathname || "/dashboard";

      navigate(destination, { replace: true });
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
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7F4]">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-200">
            <LoaderCircle size={28} className="animate-spin" />
          </div>

          <p className="text-sm font-medium text-gray-500">
            Checking your session...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen bg-[#F8F7F4] lg:grid-cols-2">

      {/* Brand panel */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#211D1A] p-12 text-white lg:flex xl:p-16">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 shadow-lg shadow-orange-500/20">
            <Pizza size={27} />
          </div>

          <span className="text-2xl font-bold tracking-tight">
            PizzaOS
          </span>
        </div>

        <div className="relative z-10 max-w-xl">

          <span className="inline-flex items-center rounded-full border border-orange-400/20 bg-orange-400/10 px-4 py-2 text-xs font-semibold tracking-[0.2em] text-orange-300">
            RESTAURANT MANAGEMENT, SIMPLIFIED
          </span>

          <h1 className="mt-8 text-5xl font-bold leading-[1.15] tracking-tight xl:text-6xl">
            Run your pizza
            <br />
            business{" "}
            <span className="text-orange-400">
              smarter.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-gray-400">
            Manage orders, kitchen operations, inventory
            and your restaurant from one powerful
            workspace.
          </p>

          <div className="mt-14 flex h-52 w-52 items-center justify-center rounded-full border border-orange-400/20 bg-orange-400/5">
            <div className="flex h-40 w-40 items-center justify-center rounded-full border border-orange-400/20 bg-orange-400/5">
              <Pizza
                size={105}
                strokeWidth={0.8}
                className="text-orange-400"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 pt-6 text-sm text-gray-500">
          © {new Date().getFullYear()} PizzaOS. All rights reserved.
        </div>
      </section>

      {/* Login panel */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">

        <div className="w-full max-w-md">

          {/* Mobile branding */}
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-white">
              <Pizza size={25} />
            </div>

            <span className="text-2xl font-bold tracking-tight text-gray-900">
              PizzaOS
            </span>
          </div>

          {/* Heading */}
          <div className="mb-9">
            <span className="text-xs font-bold tracking-[0.2em] text-orange-600">
              WELCOME BACK
            </span>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Sign in to your account
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Enter your restaurant and account details
              to continue.
            </p>
          </div>

          {/* Session error */}
          {sessionError && (
            <div
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800"
              role="alert"
            >
              {sessionError}
            </div>
          )}

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Restaurant */}
            <div>
              <label
                htmlFor="restaurantSlug"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Restaurant ID
              </label>

              <div className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 transition focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                <Store
                  size={19}
                  className="shrink-0 text-gray-400 transition group-focus-within:text-orange-500"
                />

                <input
                  id="restaurantSlug"
                  name="restaurantSlug"
                  type="text"
                  placeholder="e.g. pizzaos-varanasi"
                  value={formData.restaurantSlug}
                  onChange={handleChange}
                  autoComplete="organization"
                  required
                  maxLength={100}
                  className="w-full bg-transparent py-3.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Email address
              </label>

              <div className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 transition focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                <Mail
                  size={19}
                  className="shrink-0 text-gray-400 transition group-focus-within:text-orange-500"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                  maxLength={254}
                  className="w-full bg-transparent py-3.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Password
              </label>

              <div className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 transition focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                <LockKeyhole
                  size={19}
                  className="shrink-0 text-gray-400 transition group-focus-within:text-orange-500"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  className="w-full bg-transparent py-3.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="shrink-0 text-gray-400 transition hover:text-gray-700"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Login error */}
            {error && (
              <div
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-orange-500 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-orange-200/60 transition hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-orange-300/60 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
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

          {/* Security footer */}
          <div className="mt-8 flex items-center justify-center gap-2 border-t border-gray-200 pt-6 text-xs text-gray-500">
            <LockKeyhole size={15} className="text-green-600" />
            <span>
              Your connection is securely authenticated.
            </span>
          </div>

        </div>
      </section>
    </main>
  );
};

export default Login;
