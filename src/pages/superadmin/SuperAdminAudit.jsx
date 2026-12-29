
import { useEffect, useState } from "react";
import {
  getAuditLog,
  getAuditLogOptions,
  exportAuditLog,
} from "../../api/api";

function SuperAdminAudit() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  const [total, setTotal] = useState(0);

  const [limit] = useState(50);
  const [offset, setOffset] = useState(0);

  const [auditOptions, setAuditOptions] = useState({
    actions: [],
    areas: [],
    actors: [],
  });

  const [filters, setFilters] = useState({
    actor_id: "",
    role: "",
    action: "",
    area: "",
    entity_id: "",
    since: "",
    until: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({});

  const handleFilterChange = (name, value) => {
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleApplyFilters = () => {
    setOffset(0);
    setAppliedFilters({ ...filters });
  };

  const handleClearFilters = () => {
    const emptyFilters = {
      actor_id: "",
      role: "",
      action: "",
      area: "",
      entity_id: "",
      since: "",
      until: "",
    };

    setFilters(emptyFilters);
    setAppliedFilters({});
    setOffset(0);
  };

  const handleExportAuditLog = async () => {
    try {
      setExporting(true);
      setExportError("");

      const blob = await exportAuditLog({
        ...appliedFilters,
        since: appliedFilters.since
          ? new Date(`${appliedFilters.since}T00:00:00`).toISOString()
          : undefined,
        until: appliedFilters.until
          ? new Date(`${appliedFilters.until}T23:59:59.999`).toISOString()
          : undefined,
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `civicintel-audit-log-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export audit log:", err);
      setExportError(err.message || "Failed to export audit log.");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAuditLog({
          limit,
          offset,
          ...appliedFilters,
          since: appliedFilters.since
            ? new Date(`${appliedFilters.since}T00:00:00`).toISOString()
            : undefined,
          until: appliedFilters.until
            ? new Date(`${appliedFilters.until}T23:59:59.999`).toISOString()
            : undefined,
        });

        setAuditLogs(response.items || []);
        setTotal(response.total || 0);
      } catch (err) {
        console.error("Failed to fetch audit logs:", err);
        setError(err.message || "Failed to load audit activity.");
      } finally {
        setLoading(false);
      }
    };

    fetchAuditLogs();
  }, [limit, offset, appliedFilters]);

  useEffect(() => {
    const fetchAuditOptions = async () => {
      try {
        const response = await getAuditLogOptions();

        setAuditOptions({
          actions: response.actions || [],
          areas: response.areas || [],
          actors: response.actors || [],
        });
      } catch (err) {
        console.error("Failed to fetch audit options:", err);
      }
    };

    fetchAuditOptions();
  }, []);

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3C5D]">
            Audit & Activity
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Monitor administrative actions and important activities
            across the CivicIntel platform.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAuditLog}
          disabled={exporting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1F7A3F] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {exporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      {/* Export error */}
      {exportError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{exportError}</p>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-gray-900">
            Filter Activity
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Narrow down administrative activities using the filters below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Admin filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Administrator
            </label>

            <select
              value={filters.actor_id}
              onChange={(e) =>
                handleFilterChange("actor_id", e.target.value)
              }
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            >
              <option value="">All administrators</option>

              {auditOptions.actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name} ({actor.email})
                </option>
              ))}
            </select>
          </div>

          {/* Role filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Role
            </label>

            <select
              value={filters.role}
              onChange={(e) => handleFilterChange("role", e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            >
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>

          {/* Action filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Action
            </label>

            <select
              value={filters.action}
              onChange={(e) => handleFilterChange("action", e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            >
              <option value="">All actions</option>

              {auditOptions.actions.map((action) => (
                <option key={action.action} value={action.action}>
                  {action.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Area filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Area
            </label>

            <select
              value={filters.area}
              onChange={(e) => handleFilterChange("area", e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            >
              <option value="">All areas</option>

              {auditOptions.areas.map((area) => (
                <option key={area} value={area}>
                  {area.charAt(0).toUpperCase() + area.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Entity ID filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Entity ID
            </label>

            <input
              type="text"
              value={filters.entity_id}
              onChange={(e) =>
                handleFilterChange("entity_id", e.target.value)
              }
              placeholder="Enter entity ID"
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            />
          </div>

          {/* Since filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              From date
            </label>

            <input
              type="date"
              value={filters.since}
              onChange={(e) => handleFilterChange("since", e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            />
          </div>

          {/* Until filter */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              To date
            </label>

            <input
              type="date"
              value={filters.until}
              onChange={(e) => handleFilterChange("until", e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClearFilters}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
          >
            Clear Filters
          </button>

          <button
            type="button"
            onClick={handleApplyFilters}
            className="rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#082f49]"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {/* Audit table */}
      {!loading && !error && auditLogs.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-275 text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50/80">
                <tr>
                  <th className="px-5 py-4 font-semibold text-gray-600">
                    Admin
                  </th>
                  <th className="px-5 py-4 font-semibold text-gray-600">
                    Action
                  </th>
                  <th className="px-5 py-4 font-semibold text-gray-600">
                    Affected Item
                  </th>
                  <th className="px-5 py-4 font-semibold text-gray-600">
                    Date & Time
                  </th>
                  <th className="px-5 py-4 font-semibold text-gray-600">
                    Details
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {auditLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="transition-colors duration-150 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-gray-900">
                          {log.actor?.name || "Unknown admin"}
                        </span>

                        <span className="text-xs text-gray-500">
                          {log.actor?.email || "No email"}
                        </span>

                        <span className="w-fit rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-blue-700">
                          {log.actor?.role?.replace("_", " ") || "Unknown role"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col items-start gap-2">
                        <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                          {log.action_label || log.action}
                        </span>

                        <span className="text-xs capitalize text-gray-500">
                          {log.area || "General"}
                        </span>
                      </div>
                    </td>

                    <td className="max-w-55 px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <span
                          className="truncate font-medium text-gray-800"
                          title={log.entity_label || log.entity_id || ""}
                        >
                          {log.entity_label || "Unknown item"}
                        </span>

                        {log.entity_id && (
                          <span className="break-all text-xs text-gray-400">
                            ID: {log.entity_id}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {log.when ? (
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-gray-800">
                            {new Date(log.when).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>

                          <span className="text-xs text-gray-500">
                            {new Date(log.when).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="max-w-[320px] px-5 py-4">
                      {log.details && typeof log.details === "object" ? (
                        <div className="space-y-1.5">
                          {Object.entries(log.details)
                            .slice(0, 3)
                            .map(([key, value]) => {
                              const formattedKey = key
                                .replace(/_/g, " ")
                                .replace(/\b\w/g, (char) => char.toUpperCase());

                              const formattedValue =
                                typeof value === "object" && value !== null
                                  ? JSON.stringify(value)
                                  : String(value);

                              return (
                                <p
                                  key={key}
                                  className="truncate text-xs text-gray-600"
                                  title={`${formattedKey}: ${formattedValue}`}
                                >
                                  <span className="font-medium text-gray-800">
                                    {formattedKey}:
                                  </span>{" "}
                                  {formattedValue}
                                </p>
                              );
                            })}

                          {Object.keys(log.details).length > 3 && (
                            <p className="text-xs font-medium text-blue-600">
                              +{Object.keys(log.details).length - 3} more
                              details
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Showing {offset + 1}–
              {Math.min(offset + auditLogs.length, total)} of {total} records
            </p>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                onClick={() =>
                  setOffset((current) => Math.max(current - limit, 0))
                }
                disabled={offset === 0 || loading}
               className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
              >
                Previous
              </button>

              <button
                onClick={() => setOffset((current) => current + limit)}
                disabled={offset + limit >= total || loading}
                className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 text-center sm:p-8">
          <p className="text-sm text-gray-500">
            Loading audit activity...
          </p>
        </div>
      )}

      {/* Fetch error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && auditLogs.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 text-center sm:p-8">
          <p className="text-sm text-gray-500">
            No audit activity found.
          </p>
        </div>
      )}
    </div>
  );
}

export default SuperAdminAudit;
