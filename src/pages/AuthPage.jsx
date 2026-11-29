
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import PasswordRecovery from "./PasswordRecovery.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import civicIntelLogo from "../assets/signup.logo.png";

const initialLogin = {
  email: "",
  password: "",
  remember: false,
};

const initialSignup = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  country: "",
  password: "",
  confirmPassword: "",
  agreeToTerms: false,
};

function EyeIcon({ visible }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={
          visible
            ? "M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9 7-.2 1.2-1.3 3-3.2 4.5M6.2 6.2C3.9 7.8 2.3 10 2 12c.5 2.5 4 7 10 7 1 0 2-.2 2.9-.5"
            : "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z"
        }
      />
    </svg>
  );
}

function AuthInput({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  required = true,
  showPasswordToggle = false,
  visible,
  onToggleVisibility,
  autoComplete,
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-black"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={showPasswordToggle ? (visible ? "text" : "password") : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`w-full rounded-full border bg-transparent px-4 py-3
            text-base text-gray-800 outline-none transition-all duration-200
            placeholder:text-gray-500 focus:border-[#1F7A3F]
            focus:ring-2 focus:ring-[#1F7A3F]/15
            ${showPasswordToggle ? "pr-12" : ""}
            ${error ? "border-red-500" : "border-[#A5AAAD]"}`}
        />

        {showPasswordToggle && (
          <button
            type="button"
            onClick={onToggleVisibility}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2
              text-gray-800 transition-colors hover:text-[#1F7A3F]"
          >
            <EyeIcon visible={visible} />
          </button>
        )}
      </div>

      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function AuthPage({ mode = "login", isLoggedIn, onLogin, onSignup }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmail, resendVerification } = useAuth();
  const destination = location.state?.from;

  useEffect(() => {
    if (isLoggedIn) {
      if (location.state?.exploreDraft) {
        navigate("/compare-results", {
          replace: true,
          state: {
            comparison: location.state.exploreDraft,
          },
        });
        return;
      }

      navigate(
        {
          pathname: destination?.pathname || "/",
          hash: destination?.hash || "",
        },
        {
          replace: true,
          state: destination?.state,
        }
      );
    }
  }, [isLoggedIn, navigate, destination, location.state]);

  // Controls whether the password recovery modal is visible.
  const [showPasswordRecovery, setShowPasswordRecovery] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationOtp, setVerificationOtp] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resendingCode, setResendingCode] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = setTimeout(() => {
      setResendCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCountdown]);

  const handleBack = () => {
    if (
      destination?.pathname === "/compare-results" &&
      destination.state?.comparison
    ) {
      navigate(
      {
        pathname: "/",
        hash: "#compare-states",
      },
      {
        replace: true,
        state: {
          comparison: destination.state.comparison,
        },
      }
    );
      return;
    }

    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  };

  const isSignup = mode === "signup" || location.pathname === "/signup";

  const [login, setLogin] = useState(initialLogin);
  const [signup, setSignup] = useState(initialSignup);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const values = isSignup ? signup : login;

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    const nextValue = type === "checkbox" ? checked : value;

    if (isSignup) {
      setSignup((previous) => ({ ...previous, [name]: nextValue }));
    } else {
      setLogin((previous) => ({ ...previous, [name]: nextValue }));
    }

    setErrors((previous) => ({ ...previous, [name]: "" }));
  };

  const validate = () => {
    const nextErrors = {};

    if (isSignup) {
      if (!signup.firstName.trim()) {
        nextErrors.firstName = "Enter your first name.";
      }

      if (!signup.lastName.trim()) {
        nextErrors.lastName = "Enter your last name.";
      }

      if (!signup.country) {
        nextErrors.country = "Select your country.";
      }

      if (signup.password.length < 8) {
        nextErrors.password = "Use at least 8 characters.";
      }

      if (signup.password !== signup.confirmPassword) {
        nextErrors.confirmPassword = "Passwords do not match.";
      }

      if (!signup.agreeToTerms) {
        nextErrors.agreeToTerms = "Please accept the terms to continue.";
      }
    }

    if (!values.email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!values.password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

    const handleVerifyEmail = async (event) => {
    event.preventDefault();

    if (verifying) return;

    if (!/^\d{6}$/.test(verificationOtp)) {
      setVerificationError("Enter the six-digit verification code.");
      return;
    }

    setVerifying(true);
    setVerificationError("");
    setVerificationMessage("");

    try {
      await verifyEmail(verificationEmail, verificationOtp);

      setShowVerificationModal(false);

      navigate("/login", {
        replace: true,
        state: {
          from: destination,
          message: "Your email has been verified successfully. You can now log in.",
        },
      });
    } catch (error) {
      setVerificationError(
        error.message || "Verification failed. Please check your code."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (resendingCode || !verificationEmail) return;

    setResendingCode(true);
    setVerificationError("");
    setVerificationMessage("");

    try {
      await resendVerification(verificationEmail);

      setResendCountdown(30);
      setVerificationMessage("Code sent!");

      setTimeout(() => {
        setVerificationMessage("");
      }, 1000);
    } catch (error) {
      setVerificationError(
        error.message || "Unable to resend the verification code."
      );
    } finally {
      setResendingCode(false);
    }
  };
  
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || !validate()) return;

    setSubmitting(true);
    setErrors({});

    try {
      if (isSignup) {
        const result = await onSignup({
          firstName: signup.firstName.trim(),
          lastName: signup.lastName.trim(),
          email: signup.email.trim(),
          country: signup.country,
          password: signup.password,
          confirmPassword: signup.confirmPassword,
          termsAccepted: signup.agreeToTerms,
        });

        setVerificationEmail(result?.email || signup.email.trim());
        setVerificationOtp("");
        setVerificationError("");
        setVerificationMessage("");
        setResendCountdown(30);
        setShowVerificationModal(true);
      } else {
        await onLogin({
          email: login.email.trim(),
          password: login.password,
          remember: login.remember,
        });

        navigate(
          {
            pathname: destination?.pathname || "/",
            hash: destination?.hash || "",
          },
          {
            replace: true,
            state: destination?.state,
          }
        );
      }
    } catch (error) {
      setErrors({
        form:
          error.message ||
          "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };


  if (isLoggedIn) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#E7ECEF] px-6">
        <p className="text-gray-600">
          Redirecting you to your destination...
        </p>
      </main>
    );
  }

  return (
    <>
      {/* Existing authentication page */}
      <main className="flex min-h-screen w-full items-center justify-center bg-[#E7ECEF] p-4 sm:p-6 lg:p-8">
        <div className="grid min-h-175 w-full max-w-5xl overflow-hidden bg-[#E7ECEF] shadow-xl lg:min-h-152.5 lg:grid-cols-[45.15%_54.85%]">
          {/* Left branding panel */}
          <aside className="relative hidden overflow-hidden bg-[#0B3C5D] px-10 text-center text-white lg:flex lg:flex-col lg:pt-30">
            <div
              aria-hidden="true"
              className="absolute -right-2 -top-35 h-48 w-38 rounded-full bg-[#638399]/90"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-38 -left-3 h-48 w-40 rounded-full bg-[#638399]/90"
            />

            <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
              <Link to="/" aria-label="CivicIntel home">
                <img
                  src={civicIntelLogo}
                  alt="CivicIntel"
                  className="h-20 w-auto max-w-28.5 object-contain"
                />
              </Link>

              <p className="mt-5 text-center text-base leading-6 text-white/90">
                A public data platform for health and education indicators.
              </p>

              <div className="my-12 w-full border-t border-dashed border-white/50" />

              <h2 className="mb-3 text-center text-base font-semibold">
                WHY CREATE AN ACCOUNT?
              </h2>

              <ul className="list-disc space-y-2 text-center text-base leading-6 text-white/90">
                <li>Save comparisons for later</li>
                <li>Access previous analysis</li>
                <li>Export data (PDF, CSV, XLSX)</li>
              </ul>
            </div>
          </aside>

          {/* Right authentication panel */}
          <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-20">
            <div className="w-full max-w-152.5">
              {/* Back button */}
              <button
                type="button"
                onClick={handleBack}
                className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#0B3C5D] transition hover:border-[#1F7A3F]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    d="M19 12H5m7 7-7-7 7-7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Back
              </button>

              <header className="mb-7 text-center">
                <h1 className="text-3xl font-bold tracking-tight text-black sm:text-[42px]">
                  {isSignup ? "Create an Account" : "Welcome Back"}
                </h1>

                <p className="mt-2 text-sm text-[#555B60] sm:text-base">
                  {isSignup
                    ? "Register to access the CivicIntel testing environment."
                    : "Sign in to continue to CivicIntel."}
                </p>
              </header>

              {location.state?.message && (
                <p
                  role="status"
                  className="mb-5 rounded-xl border border-[#1F7A3F]/30 bg-[#1F7A3F]/10 px-4 py-3 text-sm text-[#176331]"
                >
                  {location.state.message}
                </p>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {isSignup && (
                  <>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <AuthInput
                        label="First Name"
                        name="firstName"
                        value={signup.firstName}
                        onChange={updateField}
                        placeholder="John"
                        autoComplete="given-name"
                        error={errors.firstName}
                      />

                      <AuthInput
                        label="Last Name"
                        name="lastName"
                        value={signup.lastName}
                        onChange={updateField}
                        placeholder="Doe"
                        autoComplete="family-name"
                        error={errors.lastName}
                      />

                      {/* <AuthInput
                        label="Phone number"
                        name="phone"
                        type="tel"
                        value={signup.phone}
                        onChange={updateField}
                        placeholder="08000000000"
                        autoComplete="tel"
                        error={errors.phone}
                      /> */}
                    </div>

                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        value={signup.email}
                        onChange={updateField}
                        placeholder="johndoe@gmail.com"
                        autoComplete="email"
                        error={errors.email}
                      />

                    <div>
                      <label
                        htmlFor="country"
                        className="mb-2 block text-sm font-medium"
                      >
                        Country
                      </label>

                      <select
                        id="country"
                        name="country"
                        value={signup.country}
                        onChange={updateField}
                        required
                        aria-invalid={Boolean(errors.country)}
                        className="w-full rounded-full border border-[#A5AAAD] bg-transparent px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/15"
                      >
                        <option value="">Select country</option>
                        {[
                          "Nigeria",
                          "Ghana",
                          "Kenya",
                          "South Africa",
                          "United States",
                          "United Kingdom",
                          "Australia",
                          "Canada",
                          "Europe",
                          "Other",
                        ].map((country) => (
                          <option key={country} value={country}>
                            {country}
                          </option>
                        ))}
                      </select>

                      {errors.country && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.country}
                        </p>
                      )}
                    </div>

                    
                  </>
                )}

                {!isSignup && (
                  <AuthInput
                    label="Email Address"
                    name="email"
                    type="email"
                    value={login.email}
                    onChange={updateField}
                    placeholder="johndoe@gmail.com"
                    autoComplete="username"
                    error={errors.email}
                  />
                )}

                <AuthInput
                  label="Password"
                  name="password"
                  value={values.password}
                  onChange={updateField}
                  placeholder={
                    isSignup ? "At least 8 characters" : "Enter your password"
                  }
                  autoComplete={
                    isSignup ? "new-password" : "current-password"
                  }
                  error={errors.password}
                  showPasswordToggle
                  visible={showPassword}
                  onToggleVisibility={() => setShowPassword((v) => !v)}
                />

                {isSignup ? (
                  <>
                    <AuthInput
                      label="Confirm Password"
                      name="confirmPassword"
                      value={signup.confirmPassword}
                      onChange={updateField}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      error={errors.confirmPassword}
                      showPasswordToggle
                      visible={showConfirmPassword}
                      onToggleVisibility={() =>
                        setShowConfirmPassword((v) => !v)
                      }
                    />

                    <div>
                      <label className="flex cursor-pointer items-start gap-3 text-xs leading-4 text-[#74797D]">
                        <input
                          type="checkbox"
                          name="agreeToTerms"
                          checked={signup.agreeToTerms}
                          onChange={updateField}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F7A3F]"
                        />
                        <span>
                          I agree to CivicIntel's terms and acknowledge the
                          platform's data usage policies.
                        </span>
                      </label>

                      {errors.agreeToTerms && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.agreeToTerms}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <label className="flex cursor-pointer items-center gap-3 text-[#74797D]">
                      <input
                        type="checkbox"
                        name="remember"
                        checked={login.remember}
                        onChange={updateField}
                        className="h-5 w-5 rounded accent-[#1F7A3F]"
                      />
                      Remember me
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowPasswordRecovery(true)}
                      className="text-sm font-medium text-[#1F7A3F] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {errors.form && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {errors.form}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group flex w-full items-center justify-center gap-3 rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-[#176331] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A3F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? "Please wait..."
                    : isSignup
                      ? "Sign Up"
                      : "Log In"}

                  <motion.span
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white p-1 text-[#0B3C5D] shadow-md shadow-black/20"
                    aria-hidden="true"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="size-4"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M12.97 3.97a.75.75 0 0 1 1.06 0l7.5 7.5a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 1 1-1.06-1.06l6.22-6.22H3a.75.75 0 0 1 0-1.5h16.19l-6.22-6.22a.75.75 0 0 1 0-1.06Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </motion.span>
                </button>
              </form>

              <p className="mt-7 text-center text-xs text-[#74797D]">
                {isSignup ? (
                  <>
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      state={location.state}
                      className="font-medium text-[#1F7A3F] hover:underline"
                    >
                      Log in.
                    </Link>
                  </>
                ) : (
                  <>
                    Don't have an account?{" "}
                    <Link
                      to="/signup"
                      state={location.state}
                      className="font-medium text-[#1F7A3F] hover:underline"
                    >
                      Sign up.
                    </Link>
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Password recovery modal sits above the existing page */}
      {showPasswordRecovery && (
        <PasswordRecovery
          onBackToLogin={() => setShowPasswordRecovery(false)}
        />
      )}

      {/* Email verification modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-3 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="verification-title"
            className="my-auto w-full max-w-md rounded-2xl bg-white p-3 shadow-2xl sm:p-7"
          >
            {/* Logo */}
            <div className="mb-2 flex justify-center">
              <img
                src={civicIntelLogo}
                alt="CivicIntel"
                className="h-10 w-auto object-contain"
              />
            </div>

            {/* Email icon */}
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#1F7A3F]/10 text-[#1F7A3F]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-8 w-8"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </div>

              <h2
                id="verification-title"
                className="text-2xl font-bold text-[#0B3C5D]"
              >
                Verify Your Email
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-600">
                We've sent a six-digit verification code to:
              </p>

              <p className="mt-1 break-all font-semibold text-[#1F7A3F]">
                {verificationEmail}
              </p>
            </div>

            {/* Verification form */}
            <form onSubmit={handleVerifyEmail} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="verificationOtp"
                  className="mb-2 block text-sm font-medium text-gray-800"
                >
                  Verification Code
                </label>

                <input
                  id="verificationOtp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={verificationOtp}
                  onChange={(event) => {
                    setVerificationOtp(
                      event.target.value.replace(/\D/g, "").slice(0, 6)
                    );
                    setVerificationError("");
                  }}
                  placeholder="Enter 6-digit code"
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-4 text-center text-xl font-semibold tracking-[0.4em] text-[#0B3C5D] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal outline-none focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/15"
                />
              </div>

              {/* Error message */}
              {verificationError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {verificationError}
                </p>
              )}

              {/* Success message */}
              {verificationMessage && (
                <p
                  role="status"
                  className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
                >
                  {verificationMessage}
                </p>
              )}

              {/* Verify button */}
              <button
                type="submit"
                disabled={verifying || verificationOtp.length !== 6}
                className="w-full rounded-full bg-[#1F7A3F] px-5 py-3 font-medium text-white transition hover:bg-[#176331] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Verify Email"}
              </button>
            </form>

            {/* Resend code */}
            <div className="mt-7 text-center">
              <p className="text-sm text-gray-600">
                Didn't receive the code?
              </p>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={resendingCode || resendCountdown > 0}
                className="mt-2 font-semibold text-[#1F7A3F]  disabled:opacity-50"
              >
                {resendingCode
                  ? "Sending..."
                  : resendCountdown > 0
                    ? `Resend code in ${resendCountdown}s`
                    : "Resend verification code"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}

export default AuthPage;
