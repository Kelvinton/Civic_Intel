
import { useState, useEffect } from "react";
import { Search, Bell, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../api/api.js";

function getNotificationDestination(notification) {
  switch (notification.kind) {
    case "pending_review":
      return "/superadmin/approvals";

    case "qa_conflicts":
      return "/superadmin/quality";

    case "poll_closing":
      return null; // Dedicated public poll route is on hold.

    default:
      return null;
  }
}

function SuperAdminHeader({ onMenuClick }) {
  const { user } = useAuth();

  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);

  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const response = await getUnreadNotificationCount();
        setUnreadCount(response.unread_count || 0);
      } catch (error) {
        console.error(
          "Failed to fetch unread notification count:",
          error
        );
      }
    }

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 60000);

    return () => clearInterval(interval);
  }, []);

  /**
 * Opens or closes the notification dropdown.
 *
 * When opened, it fetches the latest 20 notifications
 * from the backend and updates the unread notification count.
 */
  async function handleNotificationClick() {
    // Toggle the notification dropdown.
    setIsNotificationOpen((previous) => !previous);

    // If the dropdown was already open, close it without fetching again.
    if (isNotificationOpen) {
      return;
    }

    setIsLoadingNotifications(true);

    try {
      // Fetch the latest 20 notifications, including read notifications.
      const response = await getNotifications({
        unread_only: false,
        limit: 20,
        offset: 0,
      });

      setNotifications(response.items || []);
      
      setUnreadCount(response.unread_count || 0);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setIsLoadingNotifications(false);
    }
  }

  async function handleSingleNotificationClick(notification) {
    
    try {
      if (!notification.read) {
        await markNotificationAsRead(notification.id);

        // Update local state only after the backend confirms the read action.
        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, read: true }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      const destination = getNotificationDestination(notification);

      if (destination) {
        setIsNotificationOpen(false);
        navigate(destination);
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          read: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  }

  const displayName =
    user?.full_name ||
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
    "Administrator";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((name) => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b border-gray-100 bg-white px-3 sm:h-20 sm:gap-4 sm:px-5 lg:h-23 lg:px-8">
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={onMenuClick}
        className="mr-3 rounded-lg p-2 text-[#0B3C5D] transition hover:bg-gray-100 lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu size={24} />
      </button>
      {/* Search */}
      <div className="flex min-w-0 w-full max-w-105 flex-1 items-center gap-2 rounded-lg border border-gray-200 bg-[#F8FAFC] px-2.5 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <Search size={19} className="text-gray-400" />

        <input
          type="text"
          placeholder="Search platform..."
          className="min-w-0 w-full bg-transparent text-xs text-[#0B3C5D] outline-none placeholder:text-gray-400 sm:text-sm"
        />
      </div>

      {/* Right section */}
      <div className="ml-2 flex shrink-0 items-center gap-4 sm:ml-4 sm:gap-5 lg:ml-6 lg:gap-7">

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={handleNotificationClick}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#0B3C5D] transition hover:bg-[#E7ECEF]"
            aria-label={`Notifications. ${unreadCount} unread`}
            aria-expanded={isNotificationOpen}
          >
            <Bell size={22} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationOpen && (
            <div className="absolute right-0 top-full z-50 mt-3 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">

              {/* Notification panel header */}
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#0B3C5D]">
                    Notifications
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      className="text-xs font-medium text-[#1F7A3F] hover:underline"
                    >
                      Mark all as read
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    className="text-xs font-medium text-gray-500 hover:text-[#0B3C5D]"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Notification list */}
              <div className="max-h-96 overflow-y-auto">
                {isLoadingNotifications ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-500">
                    Loading notifications...
                  </p>
                ) : notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-500">
                    You have no notifications yet.
                  </p>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => handleSingleNotificationClick(notification)}
                      className={`block w-full border-b border-gray-100 px-4 py-4 text-left transition hover:bg-[#F1F5F9] last:border-b-0 ${
                        notification.read ? "bg-white" : "bg-blue-50"
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#0B3C5D]">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {notification.body}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

        {/* Super Admin profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7ECEF] text-xs font-semibold text-[#0B3C5D] sm:h-10 sm:w-10 sm:text-sm">
            {initials}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-[#0B3C5D]">
              {displayName}
            </p>

            <p className="mt-0.5 text-xs text-gray-500">
              Super Admin
            </p>
          </div>

          
        </div>
      </div>
    </header>
  );
}

export default SuperAdminHeader;
