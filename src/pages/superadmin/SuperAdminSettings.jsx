
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../api/api.js";

function SuperAdminSettings() {

    const { logout } = useAuth();
    const navigate = useNavigate();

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

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            await logout().catch(() => {});

            navigate("/login", {
            replace: true,
            state: {
                message:
                "Your password has been changed successfully. Please log in with your new password.",
            },
            });
        } catch (error) {
            setPasswordMessage(
            error.message || "Unable to update your password."
            );
        } finally {
            setPasswordLoading(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-semibold text-[#0B3C5D]">
                System Settings
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                Manage and review CivicIntel platform configuration.
                </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Platform Information
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Basic information about the CivicIntel platform.
                </p>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                    <div>
                    <p className="text-sm text-gray-500">Platform Name</p>
                    <p className="mt-1 font-medium text-gray-800">CivicIntel</p>
                    </div>

                    <div>
                    <p className="text-sm text-gray-500">Website</p>
                    <a
                        href="https://civicintelafrica.com"
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block font-medium text-[#1F7A3F] hover:underline"
                    >
                        civicintelafrica.com
                    </a>
                    </div>

                    <div className="sm:col-span-2">
                    <p className="text-sm text-gray-500">Platform Description</p>
                    <p className="mt-1 text-sm leading-6 text-gray-700">
                        A public-data exploration platform that makes Nigerian health,
                        education, and governance information easier to explore, understand,
                        and compare across states.
                    </p>
                    </div>
                </div>
            </div>

            {/* Security section */}
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Account Security
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Update your super admin account password.
                </p>

                <form onSubmit={handlePasswordUpdate} className="mt-6 space-y-5">
                    <div>
                        <label
                            htmlFor="currentPassword"
                            className="mb-2 block text-sm font-semibold text-gray-600"
                        >
                            Current Password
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
                            New Password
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
                    className="w-full rounded-full bg-[#0B3C5D] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#082F49] disabled:cursor-not-allowed disabled:opacity-60 sm:w-52"
                    >
                    {passwordLoading ? "Updating..." : "Update Password"}
                    </button>

                    {passwordMessage && (
                    <p className="text-sm font-medium text-[#0B3C5D]" role="status">
                        {passwordMessage}
                    </p>
                    )}
                </form>
            </section>

            {/* Notification Preferences */}
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
                Notification Preferences
            </h2>

            <p className="mt-1 text-sm text-gray-500">
            Choose which notifications you want to receive for your account.
            </p>

            <div className="mt-6 space-y-7">

                {/* QA Conflicts */}
                <div className="flex items-center justify-between gap-4">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">
                    New QA Conflicts
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                    Email when a dataset conflict is detected.
                    </p>
                </div>

                <label className="relative inline-flex shrink-0 cursor-pointer items-center">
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

                {/* Pending Reviews */}
                <div className="flex items-center justify-between gap-4">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">
                    Datasets Awaiting Review
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                    Daily digest of datasets awaiting review.
                    </p>
                </div>

                <label className="relative inline-flex shrink-0 cursor-pointer items-center">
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

                {/* Poll Reminders */}
                <div className="flex items-center justify-between gap-4">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">
                    Poll Closing Reminders
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                    Reminders 24 hours before a poll closes.
                    </p>
                </div>

                <label className="relative inline-flex shrink-0 cursor-pointer items-center">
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
    );
 
}

export default SuperAdminSettings;