
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";

function SuperAdminSecurity() {
  const [admins, setAdmins] = useState([]);
  const [superAdmins, setSuperAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdministrators = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [adminData, superAdminData] = await Promise.all([
        apiRequest("/admins?role=admin&limit=100&offset=0"),
        apiRequest("/admins?role=super_admin&limit=100&offset=0"),
      ]);

      
      

      setAdmins(Array.isArray(adminData) ? adminData : []);
      setSuperAdmins(
        Array.isArray(superAdminData) ? superAdminData : []
      );
    } catch (err) {
      setError(
        err.message || "Unable to load security information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadAdministrators();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadAdministrators]);

  const totalAdmins = admins.length + superAdmins.length;

  const activeAdmins = [...admins, ...superAdmins].filter(
    (admin) => admin.is_active
  ).length;

  const inactiveAdmins = [...admins, ...superAdmins].filter(
    (admin) => !admin.is_active
  ).length;

  return (
    <div className="min-h-screen min-w-0 bg-[#F4F7FA] p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#0B3C5D]">
              Security & Access
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Monitor administrator accounts and platform access.
            </p>
          </div>

          <button
            onClick={loadAdministrators}
            disabled={loading}
            className="rounded-lg bg-[#0B3C5D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#082D46] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">
            Loading security information...
          </p>
        ) : error ? (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
              <p className="text-sm text-gray-500">
                Total Administrators
              </p>
              <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                {totalAdmins}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
              <p className="text-sm text-gray-500">
                Active Accounts
              </p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {activeAdmins}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
              <p className="text-sm text-gray-500">
                Inactive Accounts
              </p>
              <p className="mt-2 text-3xl font-bold text-gray-500">
                {inactiveAdmins}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
              <p className="text-sm text-gray-500">
                Super Administrators
              </p>
              <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                {superAdmins.length}
              </p>
            </div>
                    </div>
        )}

        {/* Access Control */}
        {!loading && !error && (
          <section className="mt-8 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-[#0B3C5D]">
                Access Control
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Review administrator roles and account access status.
              </p>
            </div>

            <div className="mb-8">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                Administrators
              </h3>

              {admins.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No administrator accounts found.
                </p>
              ) : (
                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Created</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {admins.map((admin) => (
                        <tr key={admin.id}>
                          <td className="px-4 py-3 font-medium text-gray-800">
                            {admin.first_name || admin.last_name
                              ? `${admin.first_name || ""} ${admin.last_name || ""}`.trim()
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {admin.email || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            Admin
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                admin.is_active
                                  ? "bg-green-50 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {admin.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {admin.created_at
                              ? new Date(admin.created_at).toLocaleDateString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                Super Administrators
              </h3>

              {superAdmins.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No super administrator accounts found.
                </p>
              ) : (
                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Created</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {superAdmins.map((admin) => (
                        <tr key={admin.id}>
                          <td className="px-4 py-3 font-medium text-gray-800">
                            {admin.first_name || admin.last_name
                              ? `${admin.first_name || ""} ${admin.last_name || ""}`.trim()
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {admin.email || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            Super Admin
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                admin.is_active
                                  ? "bg-green-50 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {admin.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {admin.created_at
                              ? new Date(admin.created_at).toLocaleDateString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default SuperAdminSecurity;
