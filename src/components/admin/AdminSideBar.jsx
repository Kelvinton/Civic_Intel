
import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Database,
  BookOpen,
  Search,
  BarChart3,
  List,
  Settings,
  LogOut,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";
import civicIntelLogo from "../../assets/signup.logo.png";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Data Ingest", path: "/admin/data", icon: Database },
  { name: "Publish Queue", path: "/admin/publishing", icon: BookOpen },
  { name: "Q/A / Conflicts", path: "/admin/conflicts", icon: Search },
  { name: "Analytics", path: "/admin/analytics", icon: BarChart3 },
  { name: "Polls management", path: "/admin/polls", icon: List },
  { name: "Content management", path: "/admin/content", icon: List },
];

function AdminSideBar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  const displayName =
    user?.full_name ||
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
    "Administrator";

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col overflow-hidden bg-[#0B3C5D] text-white transition-transform duration-300 ease-in-out lg:w-62.5 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo and mobile close button */}
        <div className="flex h-30 shrink-0 items-center justify-between px-7">
          <img
            src={civicIntelLogo}
            alt="CivicIntel"
            className="w-30 object-contain"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-white transition hover:bg-white/10 lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* Main menu */}
        <nav className="admin-sidebar-scroll min-h-0 flex-1 overflow-y-auto px-8 pt-7">
          <p className="mb-5 text-sm font-medium uppercase text-white">
            Menu
          </p>

          <div className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
                      isActive
                        ? "font-semibold text-white"
                        : "text-white/55 hover:text-white"
                    }`
                  }
                >
                  <Icon size={20} strokeWidth={1.7} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>

          {/* General */}
          <div className="mt-10">
            <p className="mb-5 text-sm font-medium uppercase text-white">
              General
            </p>

            <div className="space-y-2">
              <NavLink
                to="/admin/settings"
                onClick={onClose}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-white/55 transition hover:text-white"
              >
                <Settings size={20} strokeWidth={1.7} />
                Settings
              </NavLink>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  logout();
                }}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm text-white/55 transition hover:text-white"
              >
                <LogOut size={20} strokeWidth={1.7} />
                Logout
              </button>
            </div>
          </div>
        </nav>

        {/* Admin profile */}
        <div className="shrink-0 border-t border-white/10 px-8 pb-8 pt-5">
          <p className="truncate text-base font-semibold">
            {displayName}
          </p>

          <p className="mt-1 truncate text-xs text-white/60">
            {user?.email || "No email available"}
          </p>

          <p className="mt-2 text-xs font-medium text-white/80">
            Administrator
          </p>
        </div>
      </aside>
    </>
  );
}

export default AdminSideBar;
