
import { Outlet } from "react-router-dom";
import { useState } from "react";

import SuperAdminSideBar from "./SuperAdminSideBar.jsx";
import SuperAdminHeader from "./SuperAdminHeader.jsx";

function SuperAdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <SuperAdminSideBar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Mobile sidebar overlay */}
      {isSidebarOpen && (
        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-black/50 backdrop-blur-[1px] lg:hidden"
          aria-label="Close navigation menu"
        />
      )}

      {/* Main area */}
      <div className="min-h-screen pl-0 lg:pl-64.5">
        {/* Header */}
        <SuperAdminHeader
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        {/* Page content */}
        <main className="min-w-0 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SuperAdminLayout;
