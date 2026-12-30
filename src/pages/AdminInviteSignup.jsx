

import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import civicIntelLogo from "../assets/signup.logo.png";

const initialForm = {
  inviteToken: "",
  name: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
};

function AdminInviteSignup({ onAdminSignup }) {
    const [searchParams] = useSearchParams();
  const invitationToken = searchParams.get("token") || "";
    const [form, setForm] = useState(() => ({
        ...initialForm,
        inviteToken: invitationToken,
    }));

   
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      form: "",
    }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.inviteToken.trim()) {
      nextErrors.inviteToken = "Enter your invitation token.";
    }

    if (!form.name.trim()) {
      nextErrors.name = "Enter your full name.";
    }

    if (!form.email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!form.phoneNumber.trim()) {
      nextErrors.phoneNumber = "Enter your phone number.";
    }

    if (form.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || !validate()) return;

    setSubmitting(true);
    setErrors({});

    try {
      await onAdminSignup(form);
      setSuccess(true);
    } catch (error) {
      setErrors({
        form:
          error.message ||
          "Registration failed. Please check your invitation details.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (name) =>
    `w-full rounded-full border bg-transparent px-4 py-3
    text-base text-gray-800 outline-none transition
    placeholder:text-gray-500 focus:border-[#1F7A3F]
    focus:ring-2 focus:ring-[#1F7A3F]/15
    ${errors[name] ? "border-red-500" : "border-[#A5AAAD]"}`;

  const renderInput = ({
    label,
    name,
    type = "text",
    placeholder,
    autoComplete,
    passwordToggle = false,
    visible = false,
    toggleVisibility,
  }) => (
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
          type={passwordToggle ? (visible ? "text" : "password") : type}
          value={form[name]}
          onChange={updateField}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          aria-invalid={Boolean(errors[name])}
          className={`${inputClass(name)} ${
            passwordToggle ? "pr-16" : ""
          }`}
        />

        {passwordToggle && (
          <button
            type="button"
            onClick={toggleVisibility}
            className="absolute right-4 top-1/2 -translate-y-1/2
              text-sm font-medium text-[#1F7A3F]"
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {errors[name] && (
        <p className="mt-1 text-xs text-red-600">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#E7ECEF] p-4 sm:p-6 lg:p-8">
      <div className="grid min-h-162.5 w-full max-w-5xl overflow-hidden bg-[#E7ECEF] shadow-xl lg:grid-cols-[45.15%_54.85%]">

        {/* Branding panel */}
        <aside className="relative hidden overflow-hidden bg-[#0B3C5D] px-10 text-center text-white lg:flex lg:flex-col lg:items-center lg:justify-center">
          <div
            aria-hidden="true"
            className="absolute -right-3.5 -top-20 h-30 w-28 rounded-full bg-[#638399]/90"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-3.5 h-30 w-28 rounded-full bg-[#638399]/90"
          />

          <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
            <Link to="/" aria-label="CivicIntel home">
              <img
                src={civicIntelLogo}
                alt="CivicIntel"
                className="h-20 w-auto max-w-28.5 object-contain"
              />
            </Link>

            <p className="mt-5 text-base leading-6 text-white/90">
              A public data platform for health, education and governance indicators.
            </p>

            <div className="my-12 w-full border-t border-dashed border-white/50" />

            <h2 className="mb-4 text-base font-semibold">
              ADMINISTRATOR ACCESS
            </h2>

            <p className="text-base leading-7 text-white/90">
              You have been invited to join the CivicIntel administration team.
              Complete your registration using the invitation token sent to
              your email.
            </p>
          </div>
        </aside>

        {/* Registration panel */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-xl">

            <Link
              to="/login"
              className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#0B3C5D] transition hover:text-[#1F7A3F]"
            >
              <span aria-hidden="true">←</span>
              Back to Login
            </Link>

            {success ? (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-12 text-center"
              >
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#1F7A3F]/10 text-3xl text-[#1F7A3F]">
                  ✓
                </div>

                <h1 className="text-3xl font-bold text-[#0B3C5D]">
                  Registration Successful
                </h1>

                <p className="mt-4 text-sm leading-6 text-gray-600">
                  Your administrator account has been created successfully.
                  You can now proceed to log in.
                </p>

                <Link
                  to="/login"
                  className="mt-8 inline-flex rounded-full bg-[#1F7A3F] px-8 py-3 text-sm font-medium text-white transition hover:bg-[#176331]"
                >
                  Continue to Login
                </Link>
              </motion.div>
            ) : (
              <>
                <header className="mb-8 text-center">
                  <h1 className="text-3xl font-bold tracking-tight text-black sm:text-[38px]">
                    Admin Registration
                  </h1>

                  <p className="mt-2 text-sm text-[#555B60] sm:text-base">
                    Complete your registration using your invitation details.
                  </p>
                </header>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-5"
                >
                  {renderInput({
                    label: "Invitation Token",
                    name: "inviteToken",
                    placeholder: "Enter your invitation token",
                    autoComplete: "off",
                  })}

                  {renderInput({
                    label: "Full Name",
                    name: "name",
                    placeholder: "John Doe",
                    autoComplete: "name",
                  })}

                  {renderInput({
                    label: "Email Address",
                    name: "email",
                    type: "email",
                    placeholder: "johndoe@gmail.com",
                    autoComplete: "email",
                  })}

                  {renderInput({
                    label: "Phone Number",
                    name: "phoneNumber",
                    type: "tel",
                    placeholder: "08000000000",
                    autoComplete: "tel",
                  })}

                  {renderInput({
                    label: "Password",
                    name: "password",
                    placeholder: "At least 8 characters",
                    autoComplete: "new-password",
                    passwordToggle: true,
                    visible: showPassword,
                    toggleVisibility: () =>
                      setShowPassword((previous) => !previous),
                  })}

                  {renderInput({
                    label: "Confirm Password",
                    name: "confirmPassword",
                    placeholder: "Re-enter your password",
                    autoComplete: "new-password",
                    passwordToggle: true,
                    visible: showConfirmPassword,
                    toggleVisibility: () =>
                      setShowConfirmPassword((previous) => !previous),
                  })}

                  {errors.form && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {errors.form}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-[#176331] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? "Registering..." : "Complete Registration"}
                  </button>
                </form>

                <p className="mt-7 text-center text-xs text-[#74797D]">
                  Already registered?{" "}
                  <Link
                    to="/login"
                    className="font-medium text-[#1F7A3F] hover:underline"
                  >
                    Log in.
                  </Link>
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminInviteSignup;
