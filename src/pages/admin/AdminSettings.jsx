
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../api/api.js";

function AdminSettings() {
    const { user, refreshUser, logout } = useAuth();
    const navigate = useNavigate();
    const [fullName, setFullName] = useState(user?.full_name || "");
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileMessage, setProfileMessage] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState("");

    const [notifications, setNotifications] = useState({
    qa_conflicts: true,
    pending_review: true,
    poll_closing: true,
    });

    const [notificationsLoading, setNotificationsLoading] = useState(false);

    useEffect(() => {
    const loadNotifications = async () => {
        try {
        const data = await apiRequest("/users/me/notifications");

        setNotifications(data);
        } catch (error) {
        console.error("Unable to load notifications:", error);
        }
    };

    loadNotifications();
    }, []);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();

        const trimmedName = fullName.trim();

        if (!trimmedName) {
            setProfileMessage("Please enter your full name.");
            return;
        }

        setProfileLoading(true);
        setProfileMessage("");

        try {
            await apiRequest("/users/me", {
            method: "PATCH",
            body: JSON.stringify({
                full_name: trimmedName,
            }),
            });

            const updatedUser = await refreshUser();

            setFullName(updatedUser?.full_name || trimmedName);
            setProfileMessage("Profile updated successfully.");
        } catch (error) {
            setProfileMessage(
            error.message || "Unable to update your profile."
            );
        } finally {
            setProfileLoading(false);
        }
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();

        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordMessage("Please complete all password fields.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordMessage("Your new passwords do not match.");
            return;
        }

        setPasswordLoading(true);
        setPasswordMessage("");

        try {
            await apiRequest("/users/me/password", {
            method: "POST",
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
            }),
            });

            setPasswordMessage("Password changed successfully. Please log in again.");

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            // The backend may already have invalidated the session.
            await logout().catch(() => {});

            navigate("/login", { replace: true });
        } catch (error) {
            setPasswordMessage(
            error.message || "Unable to update your password."
            );
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleNotificationUpdate = async (key, value) => {
        setNotificationsLoading(true);

        try {
            const data = await apiRequest("/users/me/notifications", {
            method: "PATCH",
            body: JSON.stringify({
                [key]: value,
            }),
            });

            setNotifications(data);
        } catch (error) {
            console.error("Unable to update notifications:", error);

            // Restore the previous value if the request fails.
            setNotifications((prev) => ({
            ...prev,
            [key]: !value,
            }));
        } finally {
            setNotificationsLoading(false);
        }
    };

  return (
    <div className="min-h-screen min-w-0 overflow-x-hidden bg-[#E7ECEF] px-4 py-6 sm:px-8 sm:py-8 lg:px-12">
      <div className="mx-auto min-w-0 max-w-6xl">

        {/* Page heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
            Account Settings
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Manage your admin account settings.
          </p>
        </div>

        {/* Profile section */}
        <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
            Profile
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Visible to other admin team members only.
          </p>

          {/* Admin information */}
          <div className="mt-6 flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B3C5D] text-sm font-semibold text-white">
              {(user?.full_name || "Administrator")
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((name) => name[0]?.toUpperCase())
                .join("")}
            </div>

            <div>
            <p className="text-sm font-semibold text-gray-900">
                {user?.full_name || "Administrator"}
            </p>
            <span className="mt-1 inline-block rounded-full bg-[#E7ECEF] px-3 py-1 text-xs font-semibold text-[#0B3C5D]">
                Admin
            </span>
            </div>
          </div>

          {/* Profile form */}
          <form onSubmit={handleProfileUpdate} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-semibold text-gray-600"
              >
                Full Name
              </label>

              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-[#B7C5CB] bg-[#E7ECEF] px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-gray-600"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                defaultValue={user?.email || ""}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-[#B7C5CB] bg-[#E7ECEF] px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10"
              />
            </div>

            <button
            type="submit"
            disabled={profileLoading}
            className="w-full rounded-full bg-[#1F7A3F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#176331] disabled:cursor-not-allowed disabled:opacity-60 sm:w-52"
            >
            {profileLoading ? "Saving..." : "Save Changes"}
            </button>

            {profileMessage && (
            <p className="wrap-break-word text-sm font-medium text-[#0B3C5D]" role="status">
                {profileMessage}
            </p>
            )}
          </form>
        </section>

        {/* Security section */}
        <section className="mt-6 min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
          Security
        </h2>

        <p className="mt-1 text-sm text-gray-500">
            You can change your password here.
        </p>

        <form onSubmit={handlePasswordUpdate} className="mt-6 space-y-5">
            <div>
            <label
                htmlFor="currentPassword"
                className="mb-2 block text-sm font-semibold text-gray-600"
            >
                Current password
            </label>

            <input
            id="currentPassword"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter your current password"
            className="w-full rounded-xl border border-[#B7C5CB] bg-[#E7ECEF] px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10"
            />
            </div>

            <div>
            <label
                htmlFor="newPassword"
                className="mb-2 block text-sm font-semibold text-gray-600"
            >
                New password
            </label>

            <input
            id="newPassword"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter your new password"
            className="w-full rounded-xl border border-[#B7C5CB] bg-[#E7ECEF] px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10"
            />
            </div>

            <div>
            <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold text-gray-600"
            >
                Confirm New Password
            </label>

            <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your new password"
                className="w-full rounded-xl border border-[#B7C5CB] bg-[#E7ECEF] px-4 py-3 text-sm outline-none transition focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10"
            />
            </div>

            <button
            type="submit"
            disabled={passwordLoading}
            className="w-full rounded-full bg-[#0B3C5D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#082F49] disabled:cursor-not-allowed disabled:opacity-60 sm:w-52"
            >
            {passwordLoading ? "Updating..." : "Update Password"}
            </button>

            {passwordMessage && (
            <p className="wrap-break-word text-sm font-medium text-[#0B3C5D]" role="status">
                {passwordMessage}
            </p>
            )}
        </form>
        </section>


        {/* Notifications section */}
        <section className="mt-6 min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
            Notifications
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Choose what you're notified about.
          </p>

          <div className="mt-6 space-y-7">

            {/* QA Conflicts */}
            <div className="flex min-w-0 items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-gray-600">
                  New QA Conflicts
                </h3>
                <p className="mt-1 wrap-break-word text-sm leading-5 text-gray-500">
                  Email when a dataset conflict is detected
                </p>
              </div>

              <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                <input
                type="checkbox"
                disabled={notificationsLoading}
                checked={notifications.qa_conflicts}
                onChange={(e) =>
                handleNotificationUpdate("qa_conflicts", e.target.checked)
                }
                className="peer sr-only"
                aria-label="Notify about new QA conflicts"
                />
                <span className="h-7 w-12 rounded-full bg-gray-300 transition-colors peer-checked:bg-[#1F7A3F]" />
                <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </label>
            </div>

            {/* Datasets awaiting review */}
            <div className="flex min-w-0 items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-gray-600">
                  Datasets awaiting review
                </h3>
                <p className="mt-1 wrap-break-word text-sm leading-5 text-gray-500">
                  Daily digest of pending ingests
                </p>
              </div>

              <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                <input
                type="checkbox"
                disabled={notificationsLoading}
                checked={notifications.pending_review}
                onChange={(e) =>
                handleNotificationUpdate("pending_review", e.target.checked)
                }
                className="peer sr-only"
                aria-label="Notify about datasets awaiting review"
                />
                <span className="h-7 w-12 rounded-full bg-gray-300 transition-colors peer-checked:bg-[#1F7A3F]" />
                <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </label>
            </div>

            {/* Poll closing reminders */}
            <div className="flex min-w-0 items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-gray-600">
                  Poll closing reminders
                </h3>
                <p className="mt-1 wrap-break-word text-sm leading-5 text-gray-500">
                  Notify 24 hours before a poll closes
                </p>
              </div>

              <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                <input
                type="checkbox"
                disabled={notificationsLoading}
                checked={notifications.poll_closing}
                onChange={(e) =>
                handleNotificationUpdate("poll_closing", e.target.checked)
                }
                className="peer sr-only"
                aria-label="Notify about poll closing reminders"
                />
                <span className="h-7 w-12 rounded-full bg-gray-300 transition-colors peer-checked:bg-[#1F7A3F]" />
                <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </label>
            </div>

          </div>
        </section>



      </div>
    </div>
  );
}

export default AdminSettings;
