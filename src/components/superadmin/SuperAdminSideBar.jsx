
import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  UserRound,
  LockKeyhole,
  Database,
  ClipboardCheck,
  Newspaper,
  ChartNoAxesCombined,
  History,
  Settings,
  LogOut,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";
import civicIntelLogo from "../../assets/signup.logo.png";

const navigationGroups = [
  {
    title: "Overview",
    items: [
      {
        name: "Dashboard",
        path: "/superadmin-preview",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Governance & Access",
    items: [
      {
        name: "Approval Centre",
        path: "/superadmin-preview/approvals",
        icon: ShieldCheck,
      },
      {
        name: "Admin Management",
        path: "/superadmin-preview/admins",
        icon: Users,
      },
      {
        name: "User Management",
        path: "/superadmin/users",
        icon: UserRound,
      },
      {
        name: "Security & Access",
        path: "/superadmin-preview/security",
        icon: LockKeyhole,
      },
    ],
  },
  {
    title: "Data & Content",
    items: [
      {
        name: "Data Governance",
        path: "/superadmin-preview/data",
        icon: Database,
      },
      {
        name: "Quality Assurance",
        path: "/superadmin-preview/quality",
        icon: ClipboardCheck,
      },
      {
        name: "Media & Publications",
        path: "/superadmin/media",
        icon: Newspaper,
      },
      {
        name: "Platform Analytics",
        path: "/superadmin/analytics",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    title: "Platform Oversight",
    items: [
      {
        name: "Audit & Activity",
        path: "/superadmin/audit",
        icon: History,
      },
      {
        name: "System Settings",
        path: "/superadmin/settings",
        icon: Settings,
      },
    ],
  },
];

function SuperAdminSideBar({ isOpen, onClose }) {
  const location = useLocation();

  const basePath = location.pathname.startsWith("/superadmin-preview")
    ? "/superadmin-preview"
    : "/superadmin";

  const getSuperAdminPath = (path) => path.replace(/^\/superadmin(?:-preview)?/, basePath);
  const { user, logout } = useAuth();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const displayName =
    user?.full_name ||
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
    "Administrator";

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-62.5 flex-col overflow-hidden bg-[#0B3C5D] text-white transition-transform duration-300 ease-in-out ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      } lg:translate-x-0`}
    >

      {/* Logo */}
      <div className="flex h-30 items-center justify-between px-7">
        <img
          src={civicIntelLogo}
          alt="CivicIntel"
          className="w-30 object-contain"
        />

        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-2 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X size={22} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="admin-sidebar-scroll min-h-0 flex-1 overflow-y-auto px-6 pt-5">
        {navigationGroups.map((group) => (
          <div key={group.title} className="mb-8">
            <p className="mb-4 px-3 text-xs font-medium uppercase tracking-wider text-white/60">
              {group.title}
            </p>

            <div className="space-y-1.5">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={getSuperAdminPath(item.path)}
                    end={
                      item.path === "/superadmin-preview" ||
                      item.path === "/superadmin"
                    }
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
                        isActive
                          ? "bg-white/10 font-semibold text-white"
                          : "text-white/65 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Icon size={19} strokeWidth={1.7} />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {/* General */}
        <div className="mb-6">
          <p className="mb-4 px-3 text-xs font-medium uppercase tracking-wider text-white/60">
            General
          </p>

          <button
            type="button"
            onClick={() => {
              onClose();
              logout();
            }}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm text-white/65 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut size={19} strokeWidth={1.7} />
            Logout
          </button>
        </div>
      </nav>

      {/* Super Admin Profile */}
      <div className="shrink-0 border-t border-white/10 px-6 pb-6 pt-4">
        <p className="truncate text-base font-medium">{displayName}</p>

        <p className="mt-2 pl-2 text-sm text-white/70">
          Super Admin
        </p>
      </div>
    </aside>
  );
}

export default SuperAdminSideBar;
