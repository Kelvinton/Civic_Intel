
import { useState, useEffect, useRef } from "react";
import { Search, Bell, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { searchAdmin } from "../../utility/adminSearch.js";
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../api/api.js";

function AdminHeader({ onMenuClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);

  const searchRef = useRef(null);

  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const response = await getUnreadNotificationCount();
        setUnreadCount(response.unread_count || 0);
      } catch (error) {
        console.error("Failed to fetch unread notification count:", error);
      }
    }

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 60000);

    return () => clearInterval(interval);
}, []);

  useEffect(() => {
    if (!searchQuery.trim()) return;

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");
      setSearchOpen(true);

      try {
        const results = await searchAdmin(searchQuery);
        setSearchResults(results);
      } catch (error) {
        setSearchResults([]);
        setSearchError(error.message || "Search failed.");
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setSearchOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleSearchResult(result) {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    navigate(result.path);
  }

  async function handleNotificationClick() {
    setIsNotificationOpen((previous) => !previous);

    if (isNotificationOpen) {
      return;
    }

    setIsLoadingNotifications(true);

    try {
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

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, read: true }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      if (notification.link) {
        setIsNotificationOpen(false);
        navigate(notification.link);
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
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-4 border-b border-gray-100 bg-white px-4 sm:h-20 sm:px-6 lg:h-23 lg:px-8">

      <button
            type="button"
            onClick={onMenuClick}
            className="shrink-0 rounded-lg p-2 text-[#0B3C5D] transition hover:bg-[#E7ECEF] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu size={23} />
      </button>

      {/* Search */}
      <div ref={searchRef} className="relative min-w-0 flex-1 max-w-105">
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-[#F8FAFC] px-4 py-3">
          
          <Search size={19} className="shrink-0 text-gray-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const value = e.target.value;
              setSearchQuery(value);
              setSearchOpen(true);

              if (!value.trim()) {
                setSearchResults([]);
                setSearchError("");
                setSearchLoading(false);
              }
            }}
            onFocus={() => {
              if (searchQuery.trim()) setSearchOpen(true);
            }}
            placeholder="Search admin..."
            className="w-full bg-transparent text-sm text-[#0B3C5D] outline-none placeholder:text-gray-400"
          />

          
          
        </div>

        

        {/* Search Results */}
        {searchOpen && searchQuery.trim() && (
          <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
            {searchLoading ? (
              <p className="px-4 py-4 text-sm text-gray-500">
                Searching...
              </p>
            ) : searchError ? (
              <p className="px-4 py-4 text-sm text-red-500">
                {searchError}
              </p>
            ) : searchResults.length === 0 ? (
              <p className="px-4 py-4 text-sm text-gray-500">
                No results found.
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {searchResults.map((result, index) => (
                  <button
                    key={`${result.category}-${result.id}-${index}`}
                    type="button"
                    onClick={() => handleSearchResult(result)}
                    className="w-full border-b border-gray-100 px-4 py-3 text-left transition hover:bg-[#F8FAFC] last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium text-[#0B3C5D]">
                        {result.title}
                      </p>

                      <span className="shrink-0 rounded-full bg-[#E7ECEF] px-2 py-1 text-xs text-[#0B3C5D]">
                        {result.category}
                      </span>
                    </div>

                    {result.description && (
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {result.description}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right section */}
      <div className="ml-auto flex shrink-0 items-center gap-4 sm:gap-6 lg:gap-8">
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
            <div className="absolute right-0 top-full z-50 mt-3 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">

              {/* Panel Header */}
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

              {/* Notification List */}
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

        {/* Admin profile */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E7ECEF] text-sm font-semibold text-[#0B3C5D]">
            {initials}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-[#0B3C5D]">
              {displayName}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              Admin
            </p>
          </div>

          
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
