
import { useEffect, useState } from "react";
import {
  apiRequest,
  healthRequest,
} from "../../api/api.js";

import {
  Users,
  UserRound,
  Database,
  ShieldCheck,
  AlertTriangle,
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

  const [publishedSummary, setPublishedSummary] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  const [totalAdmins, setTotalAdmins] = useState(0);
  const [totalDatasets, setTotalDatasets] = useState(0);
  const [totalPendingApprovals, setTotalPendingApprovals] = useState(0);
  const [totalOpenConflicts, setTotalOpenConflicts] = useState(0);

  const [apiHealth, setApiHealth] = useState(null);
  const [databaseHealth, setDatabaseHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState("");

  const [pendingApprovalItems, setPendingApprovalItems] = useState([]);

  const [platformActivity, setPlatformActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");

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
        }
      }
    }

    loadPublishedSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadAdminCount() {
        try {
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
            console.error("Unable to load admin count:", err);
        }
    }

    loadAdminCount();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadDatasetCount() {
      try {
        const data = await apiRequest("/datasets?limit=100&offset=0");

        if (isMounted) {
          setTotalDatasets(data.total ?? data.items?.length ?? 0);
        }
      } catch (err) {
        console.error("Unable to load dataset count:", err);
      }
    }

    loadDatasetCount();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadPendingApprovals() {
      try {
        const data = await apiRequest("/indicator-review");

        if (isMounted) {
          const items = Array.isArray(data) ? data : [];

          setPendingApprovalItems(items);
          setTotalPendingApprovals(items.length);
        }
      } catch (err) {
        console.error("Unable to load pending approvals:", err);
      }
    }

    loadPendingApprovals();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadOpenConflicts() {
      try {
        const data = await apiRequest("/analytics/summary");

        if (isMounted) {
          setTotalOpenConflicts(data.conflicts?.open ?? 0);
        }
      } catch (err) {
        console.error("Unable to load open conflicts:", err);
      }
    }

    loadOpenConflicts();

    return () => {
      isMounted = false;
    };
  }, []);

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
    }

    loadSystemHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadPlatformActivity() {
      try {
        setActivityLoading(true);
        setActivityError("");

        const data = await apiRequest("/datasets?limit=100&offset=0");

        if (isMounted) {
          const datasets = data.items ?? [];

          setPlatformActivity(datasets);
        }
      } catch (err) {
        if (isMounted) {
          setActivityError(
            err.message || "Unable to load platform activity."
          );
        }
      } finally {
        if (isMounted) {
          setActivityLoading(false);
        }
      }
    }

    loadPlatformActivity();

    return () => {
      isMounted = false;
    };
  }, []);

  const activityEvents = platformActivity.flatMap((dataset) => {
    const events = [];

    // Dataset submitted
    if (dataset.created_at) {
      events.push({
        id: `${dataset.id}-submitted`,
        type: "submitted",
        title: "Dataset submitted",
        description: dataset.title,
        user: dataset.submitted_by || "Unknown user",
        date: dataset.created_at,
      });
    }

    // Dataset approved or reviewed
    if (dataset.reviewed_at) {
      events.push({
        id: `${dataset.id}-reviewed`,
        type: dataset.status,
        title:
          dataset.status === "approved"
            ? "Dataset approved"
            : dataset.status === "rejected"
              ? "Dataset rejected"
              : "Dataset reviewed",
        description: dataset.title,
        user: dataset.reviewed_by || "Unknown reviewer",
        date: dataset.reviewed_at,
      });
    }

    // Dataset updated
    if (
      dataset.updated_at &&
      dataset.updated_at !== dataset.created_at &&
      dataset.updated_at !== dataset.reviewed_at
    ) {
      events.push({
        id: `${dataset.id}-updated`,
        type: "updated",
        title: "Dataset updated",
        description: dataset.title,
        user: dataset.reviewed_by || dataset.submitted_by || "Unknown user",
        date: dataset.updated_at,
      });
    }

    return events;
  }).sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-semibold text-[#0B3C5D]">
          Super Admin Dashboard
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Monitor, manage and oversee the CivicIntel platform.
        </p>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {overviewCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#E7ECEF]">
                  <Icon size={21} className="text-[#0B3C5D]" />
                </div>
              </div>

              <p className="mt-5 text-3xl font-semibold text-[#0B3C5D]">
                {card.title === "Total Admins"
                ? totalAdmins
                : card.title === "Total Datasets"
                  ? totalDatasets
                  : card.title === "Pending Approvals"
                    ? totalPendingApprovals
                    : card.title === "Open Conflicts"
                      ? totalOpenConflicts
                      : "—"}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                {card.title === "Total Admins"
                ? "Registered platform administrators"
                : card.title === "Total Datasets"
                  ? "Datasets in the platform"
                  : card.title === "Pending Approvals"
                    ? "Indicators awaiting approval"
                    : "User accounts on the platform"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Dashboard sections */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Pending approvals */}
        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Pending Approvals
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Indicators proposed from uploads that are waiting for approval.
            </p>
          </div>

          {pendingApprovalItems.length === 0 ? (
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
                      Proposed by: <span className="font-medium text-gray-700">{item.proposed_by}</span>
                    </p>

                    <p>
                      Values: <span className="font-medium text-gray-700">{item.value_count}</span>
                    </p>

                    <p>
                      Unit: <span className="font-medium text-gray-700">{item.unit}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Admin activity */}
        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Admin Activity
            </h2>

            <p className="mt-6 text-sm text-gray-500">
              Admin activity logs are not yet available.
            </p>
          </div>
        </section>

        {/* Platform data overview */}
        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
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
        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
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
      <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Recent Platform Activity
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Recent dataset submissions, reviews and updates.
          </p>
        </div>

        {activityLoading ? (
          <p className="mt-6 text-sm text-gray-500">
            Loading platform activity...
          </p>
        ) : activityError ? (
          <p className="mt-6 text-sm text-red-500">
            {activityError}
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
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        event.type === "approved"
                          ? "bg-green-50 text-green-700"
                          : event.type === "rejected"
                            ? "bg-red-50 text-red-700"
                            : event.type === "submitted"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-blue-50 text-blue-700"
                      }`}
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
    </div>
  );
}

export default SuperAdminDashboard;
