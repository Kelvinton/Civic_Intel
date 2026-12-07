
import { Outlet } from "react-router-dom";

import SuperAdminSideBar from "./SuperAdminSideBar.jsx";
import SuperAdminHeader from "./SuperAdminHeader.jsx";

function SuperAdminLayout() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <SuperAdminSideBar />

      {/* Main area */}
      <div className="min-h-screen pl-64.5">
        {/* Header */}
        <SuperAdminHeader />

        {/* Page content */}
        <main className="p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SuperAdminLayout;
