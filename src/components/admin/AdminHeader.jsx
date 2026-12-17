
import { useState, useEffect, useRef } from "react";
import { Search, Bell, ChevronDown, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { searchAdmin } from "../../utility/adminSearch.js";

function AdminHeader({ onMenuClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef(null);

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
    <header className="flex h-16 sm:h-20 lg:h-23 w-full items-center gap-3 border-b border-gray-100 bg-white px-4 sm:px-6 lg:px-8">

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

          <button
            type="button"
            onClick={onMenuClick}
            className="shrink-0 rounded-lg p-2 text-[#0B3C5D] transition hover:bg-[#E7ECEF] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu size={23} />
          </button>
          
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
      <div className="flex shrink-0 items-center gap-3 sm:ml-4 sm:gap-5 lg:gap-7">
        {/* Notifications */}
        <div className="relative">
          <Bell size={22} className="text-[#0B3C5D]" />

          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" />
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

          <ChevronDown size={17} className="text-gray-500" />
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
