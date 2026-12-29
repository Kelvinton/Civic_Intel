
import { useEffect, useRef, useState } from "react";
import {
  apiRequest,
  healthRequest,
  getAuditLog,
} from "../../api/api.js";

import {
  Users,
  UserRound,
  Database,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

const overviewCards = [
  {
    title: "Total Admins",
    icon: Users,
  },
  {
    title: "Total Users",
    icon: UserRound,
  },
  {
    title: "Total Datasets",
    icon: Database,
  },
  {
    title: "Pending Approvals",
    icon: ShieldCheck,
  },
  {
    title: "Open Conflicts",
    icon: AlertTriangle,
  },
];

function SuperAdminDashboard() {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshPendingCountRef = useRef(0);
  const finishRefreshRequest = () => {
    if (refreshPendingCountRef.current > 0) {
      refreshPendingCountRef.current -= 1;

      if (refreshPendingCountRef.current === 0) {
        setRefreshing(false);
      }
    }
  };

  const handleRefresh = () => {
    if (refreshing) return;

    refreshPendingCountRef.current = 8;
    setRefreshing(true);
    setRefreshKey((prev) => prev + 1);
  };

  const [publishedSummary, setPublishedSummary] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  const [totalAdmins, setTotalAdmins] = useState(0);

  const [totalAdminsLoading, setTotalAdminsLoading] = useState(true);
  const [totalAdminsError, setTotalAdminsError] = useState("");

  const [totalUsers, setTotalUsers] = useState(0);
  const [totalUsersLoading, setTotalUsersLoading] = useState(true);
  const [totalUsersError, setTotalUsersError] = useState("");

  const [totalDatasets, setTotalDatasets] = useState(0);
  const [totalDatasetsLoading, setTotalDatasetsLoading] = useState(true);
  const [totalDatasetsError, setTotalDatasetsError] = useState("");



  const [datasets, setDatasets] = useState([]);
  const [datasetsLoading, setDatasetsLoading] = useState(true);
  const [datasetsError, setDatasetsError] = useState("");
  const [totalPendingApprovals, setTotalPendingApprovals] = useState(0);
  const [totalOpenConflicts, setTotalOpenConflicts] = useState(0);

  const [openConflictsLoading, setOpenConflictsLoading] = useState(true);
  const [openConflictsError, setOpenConflictsError] = useState("");

  const [apiHealth, setApiHealth] = useState(null);
  const [databaseHealth, setDatabaseHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState("");

  const [pendingApprovalItems, setPendingApprovalItems] = useState([]);
  const [pendingApprovalLoading, setPendingApprovalLoading] = useState(true);
  const [pendingApprovalError, setPendingApprovalError] = useState("");



  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState(true);
  const [auditLogsError, setAuditLogsError] = useState("");

  const platformActivity = auditLogs;

  const adminActivity = auditLogs.filter(
    (log) =>
      log.actor?.role === "admin" ||
      log.actor?.role === "super_admin"
  ).slice(0, 5);

  const adminActivityLoading = auditLogsLoading;
  const adminActivityError = auditLogsError;

  useEffect(() => {
    let isMounted = true;

    async function loadPublishedSummary() {
      try {
        setSummaryLoading(true);
        setSummaryError("");

        const data = await apiRequest("/published/summary");

        if (isMounted) {
          setPublishedSummary(data.items ?? []);
        }
      } catch (err) {
        if (isMounted) {
          setSummaryError(
            err.message || "Unable to load published data summary."
          );
        }
      } finally {
        if (isMounted) {
          setSummaryLoading(false);
          finishRefreshRequest();
        }
      }
    }


    loadPublishedSummary();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadAdminCount() {
      try {
        setTotalAdminsLoading(true);
        setTotalAdminsError("");

        const [adminsData, superAdminsData] = await Promise.all([
          apiRequest("/admins?role=admin&limit=100&offset=0"),
          apiRequest("/admins?role=super_admin&limit=100&offset=0"),
        ]);

        if (isMounted) {
          const admins = Array.isArray(adminsData)
            ? adminsData
            : [];

          const superAdmins = Array.isArray(superAdminsData)
            ? superAdminsData
            : [];

          setTotalAdmins(admins.length + superAdmins.length);
        }
      } catch (err) {
        if (isMounted) {
          setTotalAdminsError(
            err.message || "Unable to load admin count."
          );
        }
      } finally {
        if (isMounted) {
          setTotalAdminsLoading(false);
          finishRefreshRequest();
        }
      }
    }

    loadAdminCount();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadDatasetCount() {
      try {
        setTotalDatasetsLoading(true);
        setTotalDatasetsError("");
        setDatasetsLoading(true);
        setDatasetsError("");

        const data = await apiRequest("/datasets?limit=100&offset=0");

        if (isMounted) {
          setTotalDatasets(data.total ?? data.items?.length ?? 0);
          setDatasets(data.items || []);
        }
      } catch (err) {
        if (isMounted) {
          setTotalDatasetsError(
            err.message || "Unable to load dataset count."
          );

          setDatasetsError(
            err.message || "Unable to load recent datasets."
          );
        }
      } finally {
        if (isMounted) {
          setTotalDatasetsLoading(false);
          setDatasetsLoading(false);
        }
        finishRefreshRequest();
      }
    }

    loadDatasetCount();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadUserCount() {
      try {
        setTotalUsersLoading(true);
        setTotalUsersError("");

        const data = await apiRequest("/users?limit=1&offset=0");

        if (isMounted) {
          setTotalUsers(data.total ?? 0);
        }
      } catch (err) {
        if (isMounted) {
          setTotalUsersError(
            err.message || "Unable to load registered users."
          );
        }
      } finally {
        if (isMounted) {
          setTotalUsersLoading(false);
          finishRefreshRequest();
        }
      }
    }

    loadUserCount();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);



  useEffect(() => {
    let isMounted = true;

    async function loadPendingApprovals() {
      try {
        setPendingApprovalLoading(true);
        setPendingApprovalError("");

        const data = await apiRequest("/indicator-review");

        if (isMounted) {
          const items = Array.isArray(data) ? data : [];

          setPendingApprovalItems(items);
          setTotalPendingApprovals(items.length);
        }
      } catch (err) {
        if (isMounted) {
          setPendingApprovalError(
            err.message || "Unable to load pending approvals."
          );
        }
      } finally {
        if (isMounted) {
          setPendingApprovalLoading(false);
          finishRefreshRequest();
        }
      }
    }

    loadPendingApprovals();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadOpenConflicts() {
      try {
        setOpenConflictsLoading(true);
        setOpenConflictsError("");

        const data = await apiRequest("/analytics/summary");

        if (isMounted) {
          setTotalOpenConflicts(data.conflicts?.open ?? 0);
        }
      } catch (err) {
        if (isMounted) {
          setOpenConflictsError(
            err.message || "Unable to load open conflicts."
          );
        }
      } finally {
        if (isMounted) {
          setOpenConflictsLoading(false);
          finishRefreshRequest();
        }
      }
    }

    loadOpenConflicts();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadSystemHealth() {
      setHealthLoading(true);
      setHealthError("");

      const [apiResult, databaseResult] = await Promise.allSettled([
        healthRequest("/health"),
        healthRequest("/health/db"),
      ]);

      if (!isMounted) return;

      if (apiResult.status === "fulfilled") {
        setApiHealth(apiResult.value);
      } else {
        setApiHealth(null);
      }

      if (databaseResult.status === "fulfilled") {
        setDatabaseHealth(databaseResult.value);
      } else {
        setDatabaseHealth(null);
      }

      if (
        apiResult.status === "rejected" ||
        databaseResult.status === "rejected"
      ) {
        setHealthError("One or more system health checks failed.");
      }

      setHealthLoading(false);
      finishRefreshRequest();
    }

    loadSystemHealth();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);



  useEffect(() => {
    let isMounted = true;

    const loadAdminActivity = async () => {
      try {
        setAuditLogsLoading(true);
        setAuditLogsError("");

        const response = await getAuditLog({
          limit: 50,
          offset: 0,
        });

        if (isMounted) {
          setAuditLogs(response.items || []);
        }
      } catch (error) {
        if (isMounted) {
          setAuditLogsError(
            error.message || "Failed to load activity."
          );
        }
      } finally {
        if (isMounted) {
          setAuditLogsLoading(false);
          finishRefreshRequest();
        }

      }
    };

    loadAdminActivity();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const activityEvents = platformActivity
  .map((log) => ({
    id: log.id,
    title: log.action_label || log.action || "Platform activity",
    type: log.area || "General",
    description:
      log.entity_label || log.entity_id || "No item details available",
    user: log.actor?.name || "Unknown admin",
    date: log.when,
  }))
  .sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#0B3C5D] sm:text-2xl">
            Super Admin Dashboard
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor, manage and oversee the CivicIntel platform.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#0B3C5D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#124F75] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3 2xl:grid-cols-5">
        {overviewCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#E7ECEF]">
                  <Icon size={21} className="text-[#0B3C5D]" />
                </div>
              </div>

              <p className="mt-4 text-2xl font-semibold text-[#0B3C5D] sm:mt-5 sm:text-3xl">
                {card.title === "Total Admins"
                ? totalAdminsLoading
                  ? "..."
                  : totalAdminsError
                    ? "—"
                    : totalAdmins
                : card.title === "Total Users"
                  ? totalUsersLoading
                    ? "..."
                    : totalUsersError
                      ? "—"
                      : totalUsers
                  : card.title === "Total Datasets"
                ? totalDatasetsLoading
                  ? "..."
                  : totalDatasetsError
                    ? "—"
                    : totalDatasets
                  : card.title === "Pending Approvals"
                    ? pendingApprovalLoading
                      ? "..."
                      : pendingApprovalError
                        ? "—"
                        : totalPendingApprovals
                    : card.title === "Open Conflicts"
                    ? openConflictsLoading
                      ? "..."
                      : openConflictsError
                        ? "—"
                        : totalOpenConflicts
                    : "—"}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                {card.title === "Total Admins"
                ? totalAdminsError
                  ? "Unable to load admin count"
                  : "Registered platform administrators"
                : card.title === "Total Datasets"
                ? totalDatasetsError
                  ? "Unable to load dataset count"
                  : "Datasets in the platform"
                                : card.title === "Total Users"
                ? totalUsersError
                  ? "Unable to load registered users"
                  : "Registered users on the platform"
                : card.title === "Pending Approvals"
                  ? "Indicators awaiting approval"
                  : openConflictsError
                  ? "Unable to load conflict count"
                  : "Platform overview"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Dashboard sections */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Pending approvals */}
        <section className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Pending Approvals
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Indicators proposed from uploads that are waiting for approval.
            </p>
          </div>

          {pendingApprovalLoading ? (
            <p className="mt-6 text-sm text-gray-500">
              Loading pending approvals...
            </p>
          ) : pendingApprovalError ? (
            <p className="mt-6 text-sm text-red-500">
              {pendingApprovalError}
            </p>
          ) : pendingApprovalItems.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">
              No indicators are currently awaiting approval.
            </p>
          ) : (
            <div className="mt-6 space-y-3">
              {pendingApprovalItems.map((item) => (
                <div
                  key={item.key}
                  className="rounded-lg border border-gray-100 bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B3C5D]">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-xs capitalize text-gray-500">
                        {item.sector} · {item.category}
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                      Awaiting approval
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500">
                    <p>
                      Proposed by:{" "}
                      <span className="font-medium text-gray-700">
                        {item.proposed_by}
                      </span>
                    </p>

                    <p>
                      Values:{" "}
                      <span className="font-medium text-gray-700">
                        {item.value_count}
                      </span>
                    </p>

                    <p>
                      Unit:{" "}
                      <span className="font-medium text-gray-700">
                        {item.unit}
                      </span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>


        {/* Admin activity */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Admin Activity
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Latest actions performed by administrators.
            </p>
          </div>

          {adminActivityLoading ? (
            <p className="mt-6 text-sm text-gray-500">
              Loading admin activity...
            </p>
          ) : adminActivityError ? (
            <p className="mt-6 text-sm text-red-600">
              {adminActivityError}
            </p>
          ) : adminActivity.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">
              No admin activity recorded yet.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-gray-100">
              {adminActivity.map((log) => (
                <div key={log.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-sm font-medium text-gray-900">
                      {log.action_label || log.action || "Admin action"}
                    </p>

                    <span className="text-xs text-gray-500">
                      {log.when
                        ? new Date(log.when).toLocaleString()
                        : "Date unavailable"}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-gray-600">
                    {log.actor?.name || "Unknown admin"}
                    {log.actor?.role ? ` · ${log.actor.role}` : ""}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {log.area || "General"}
                    {log.entity_label ? ` · ${log.entity_label}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Platform data overview */}
        <section className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Platform Data Overview
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Published indicator summaries across Nigeria's 36 states and FCT.
            </p>
          </div>

          {summaryLoading ? (
            <p className="mt-6 text-sm text-gray-500">
              Loading platform data...
            </p>
          ) : summaryError ? (
            <p className="mt-6 text-sm text-red-500">
              {summaryError}
            </p>
          ) : publishedSummary.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">
              No published indicator summaries available.
            </p>
          ) : (
            <div className="mt-6 space-y-6">
              {["health", "education", "governance"].map((sector) => {
                const indicators = publishedSummary.filter(
                  (item) => item.sector === sector
                );

                if (indicators.length === 0) return null;

                return (
                  <div key={sector}>
                    <h3 className="mb-3 text-sm font-semibold capitalize text-[#0B3C5D]">
                      {sector}
                      <span className="ml-2 font-normal text-gray-400">
                        ({indicators.length} indicators)
                      </span>
                    </h3>

                    <div className="space-y-3">
                      {indicators.slice(0, 4).map((item) => (
                        <div
                          key={item.indicator_key}
                          className="flex flex-col justify-between gap-2 rounded-lg bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-700">
                              {item.indicator}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {item.year} · {item.based_on} of {item.states_total} states
                            </p>
                          </div>

                          <p className="text-sm font-semibold text-[#0B3C5D]">
                            {Number(item.average).toLocaleString("en-NG", {
                              maximumFractionDigits: 2,
                            })}{" "}
                            {item.unit}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* System alerts */}
        <section className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              System Alerts
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Current API and database health status.
            </p>
          </div>

          {healthLoading ? (
            <p className="mt-6 text-sm text-gray-500">
              Checking system health...
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {/* API status */}
              <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    API Service
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Backend availability
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    apiHealth?.status === "ok"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {apiHealth?.status === "ok" ? "Operational" : "Unavailable"}
                </span>
              </div>

              {/* Database status */}
              <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Database
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Database connectivity
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    databaseHealth?.status === "ok" &&
                    databaseHealth?.database === "connected"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {databaseHealth?.status === "ok" &&
                  databaseHealth?.database === "connected"
                    ? "Connected"
                    : "Unavailable"}
                </span>
              </div>

              {/* Health check warning */}
              {healthError && (
                <div className="rounded-lg border border-red-100 bg-red-50 p-4">
                  <p className="text-sm font-medium text-red-700">
                    System health warning
                  </p>

                  <p className="mt-1 text-xs text-red-600">
                    {healthError}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

      </div>

      {/* Recent platform activity */}
      <section className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Recent Platform Activity
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Recent administrative actions across the CivicIntel platform.
          </p>
        </div>

        {auditLogsLoading ? (
          <p className="mt-6 text-sm text-gray-500">
            Loading platform activity...
          </p>
        ) : auditLogsError ? (
          <p className="mt-6 text-sm text-red-500">
            {auditLogsError}
          </p>
        ) : activityEvents.length === 0 ? (
          <p className="mt-6 text-sm text-gray-500">
            No platform activity is available yet.
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {activityEvents.slice(0, 10).map((event) => (
              <div
                key={event.id}
                className="flex flex-col gap-3 border-b border-gray-100 pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#0B3C5D]">
                      {event.title}
                    </h3>

                    <span
                      className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                    >
                      {event.type}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-gray-600">
                    {event.description}
                  </p>

                  <p className="mt-2 text-xs text-gray-400">
                    By {event.user}
                  </p>
                </div>

                <p className="shrink-0 text-xs text-gray-400">
                  {new Date(event.date).toLocaleString("en-NG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>


      {/* Recent Dataset Submissions */}
      <section className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Recent Dataset Submissions
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Recently submitted datasets across the platform.
          </p>
        </div>

        {datasetsLoading ? (
          <p className="mt-6 text-sm text-gray-500">
            Loading recent datasets...
          </p>
        ) : datasetsError ? (
          <p className="mt-6 text-sm text-red-500">
            {datasetsError}
          </p>
        ) : datasets.length === 0 ? (
          <p className="mt-6 text-sm text-gray-500">
            No datasets have been submitted yet.
          </p>
        ) : (
          <div className="mt-6 max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-200">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3 font-medium">Dataset</th>
                  <th className="px-4 py-3 font-medium">Publisher</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date Submitted</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {datasets.slice(0, 5).map((dataset) => (
                  <tr key={dataset.id} className="text-sm">
                    <td className="px-4 py-4 font-medium text-[#0B3C5D]">
                      {dataset.title || "Untitled dataset"}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {dataset.publisher ||
                        dataset.submitted_by ||
                        "Unknown"}
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium capitalize text-blue-700">
                        {dataset.status || "Unknown"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-gray-500">
                      {dataset.created_at
                        ? new Date(dataset.created_at).toLocaleDateString(
                            "en-NG",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }
                          )
                        : "Date unavailable"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}

export default SuperAdminDashboard;
