
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  MailCheck,
  MailWarning,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import { apiRequest } from "../../api/api.js";

function SuperAdminUsers() {
    const [users, setUsers] = useState([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [analyticsUsers, setAnalyticsUsers] = useState([]);
    const [analyticsTotalUsers, setAnalyticsTotalUsers] = useState(0);

    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [analyticsError, setAnalyticsError] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [usersRefreshing, setUsersRefreshing] = useState(false);

    const [search, setSearch] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [accountFilter, setAccountFilter] = useState("all");

    const [currentPage, setCurrentPage] = useState(1);
    const usersPerPage = 10;

    const [dateRange, setDateRange] = useState("all");
  

    const fetchUsers = useCallback(async ({ refresh = false } = {}) => {
      setError("");

      if (refresh) {
          setLoading(true);
      }

      setUsersRefreshing(true);

      try {
        const params = new URLSearchParams({
          account: accountFilter,
          sort: "newest",
          limit: usersPerPage.toString(),
          offset: ((currentPage - 1) * usersPerPage).toString(),
        });

        if (search.trim()) {
          params.set("search", search.trim());
        }

        const data = await apiRequest(`/users?${params.toString()}`);

        setUsers(data.items || []);
        setTotalUsers(data.total || 0);
      } catch (err) {
         setError(err.message || "Unable to load users.");
      } finally {
          setLoading(false);
          setUsersRefreshing(false);
      }
    }, [search, accountFilter, currentPage, usersPerPage]);

    useEffect(() => {
        const loadUsers = async () => {
            await fetchUsers();
        };

        loadUsers();
    }, [fetchUsers]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setCurrentPage(1);
            setSearch(searchInput);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchInput]);


    const fetchAnalyticsUsers = useCallback(async () => {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const data = await apiRequest(
          "/users?account=all&sort=newest&limit=100&offset=0"
        );

        setAnalyticsUsers(data.items || []);
        setAnalyticsTotalUsers(data.total || 0);
      } catch (err) {
        setAnalyticsError(
          err.message || "Unable to load user analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    }, []);
    
    useEffect(() => {
      const timer = setTimeout(() => {
        fetchAnalyticsUsers();
      }, 0);

      return () => clearTimeout(timer);
    }, [fetchAnalyticsUsers]);


    const activeUsers = analyticsUsers.filter((user) => user.is_active).length;
    const inactiveUsers = analyticsUsers.filter((user) => !user.is_active).length;
    const verifiedUsers = analyticsUsers.filter((user) => user.email_verified).length;
    const unverifiedUsers = analyticsUsers.filter((user) => !user.email_verified).length;
    const lockedUsers = analyticsUsers.filter((user) => user.locked).length;


    const filteredAnalyticsUsers = analyticsUsers.filter((user) => {
      if (dateRange === "all") return true;

        if (!user.created_at) return false;

        const registrationDate = new Date(user.created_at);

        if (Number.isNaN(registrationDate.getTime())) return false;

        const today = new Date();
        const startDate = new Date();

        startDate.setDate(today.getDate() - 30);

        if (dateRange === "3") {
          startDate.setMonth(today.getMonth() - 3);
        } else if (dateRange === "6") {
          startDate.setMonth(today.getMonth() - 6);
        } else if (dateRange === "12") {
          startDate.setMonth(today.getMonth() - 12);
        }

        return registrationDate >= startDate && registrationDate <= today;
      });

      const monthlyRegistrations = filteredAnalyticsUsers.reduce((acc, user) => {
        if (!user.created_at) return acc;

        const date = new Date(user.created_at);

        if (Number.isNaN(date.getTime())) return acc;

        const monthKey = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;

        acc[monthKey] = (acc[monthKey] || 0) + 1;

        return acc;
    }, {});

    const allMonthlyRegistrations = analyticsUsers.reduce((acc, user) => {
      if (!user.created_at) return acc;

      const date = new Date(user.created_at);

      if (Number.isNaN(date.getTime())) return acc;

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      acc[monthKey] = (acc[monthKey] || 0) + 1;

      return acc;
    }, {});

    const registrationMonths = Object.entries(monthlyRegistrations)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({
        month,
        label: new Date(`${month}-01T00:00:00`).toLocaleDateString("en-NG", {
        month: "short",
        year: "numeric",
        }),
        count,
    }));

   

    const latestMonth = registrationMonths[registrationMonths.length - 1];

    const today = new Date();

    const currentMonthKey = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}`;

    const completedMonths = Object.keys(allMonthlyRegistrations)
      .filter((month) => month < currentMonthKey)
      .sort();

    const latestCompletedMonthKey =
      completedMonths[completedMonths.length - 1];

    const latestCompletedDate = latestCompletedMonthKey
      ? new Date(`${latestCompletedMonthKey}-01T00:00:00`)
      : null;

    const previousCompletedDate = latestCompletedDate
      ? new Date(
          latestCompletedDate.getFullYear(),
          latestCompletedDate.getMonth() - 1,
          1
        )
      : null;

    const previousCompletedMonthKey = previousCompletedDate
      ? `${previousCompletedDate.getFullYear()}-${String(
          previousCompletedDate.getMonth() + 1
        ).padStart(2, "0")}`
      : null;

    const latestCompletedCount = latestCompletedMonthKey
      ? allMonthlyRegistrations[latestCompletedMonthKey]
      : 0;

    const previousCompletedCount = previousCompletedMonthKey
      ? allMonthlyRegistrations[previousCompletedMonthKey] || 0
      : 0;

    const monthlyGrowth =
      latestCompletedMonthKey && previousCompletedCount > 0
        ? ((latestCompletedCount - previousCompletedCount) /
            previousCompletedCount) *
          100
        : null;

    const latestCompletedMonthLabel = latestCompletedMonthKey
      ? new Date(`${latestCompletedMonthKey}-01T00:00:00`).toLocaleDateString(
          "en-NG",
          { month: "long", year: "numeric" }
        )
      : "";

    const previousCompletedMonthLabel = previousCompletedMonthKey
      ? new Date(`${previousCompletedMonthKey}-01T00:00:00`).toLocaleDateString(
          "en-NG",
          { month: "long", year: "numeric" }
        )
      : "";


    
    const cumulativeRegistrations = Object.entries(allMonthlyRegistrations)
    .sort(([a], [b]) => a.localeCompare(b))
    .reduce((acc, [month, count]) => {
      const previousTotal =
        acc.length > 0 ? acc[acc.length - 1].total : 0;

      acc.push({
        month,
        total: previousTotal + count,
      });

      return acc;
    }, []);


    const chartWidth = 700;
    const chartHeight = 240;
    const chartPadding = {
    top: 25,
    right: 25,
    bottom: 40,
    left: 40,
    };

    const getChartPoints = (data, valueKey) => {
    const maxValue = Math.max(
        ...data.map((item) => item[valueKey]),
        1
    );

    const usableWidth =
        chartWidth - chartPadding.left - chartPadding.right;

    const usableHeight =
        chartHeight - chartPadding.top - chartPadding.bottom;

    return data.map((item, index) => ({
        ...item,
        x:
        chartPadding.left +
        (data.length > 1
            ? (index / (data.length - 1)) * usableWidth
            : usableWidth / 2),
        y:
        chartPadding.top +
        usableHeight -
        (item[valueKey] / maxValue) * usableHeight,
    }));
    };

    const monthlyChartPoints = getChartPoints(
    registrationMonths,
    "count"
    );

    const visibleCumulativeRegistrations = cumulativeRegistrations.filter(
      (item) => registrationMonths.some((month) => month.month === item.month)
    );

    const cumulativeChartPoints = getChartPoints(
      visibleCumulativeRegistrations,
      "total"
    );



    const totalPages = Math.ceil(totalUsers / usersPerPage);
  return (

    
    <div className="min-w-0 space-y-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#1F7A3F]">
            Platform Oversight
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
            User Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor registered users, account status and platform growth.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await Promise.all([
              fetchUsers({ refresh: true }),
              fetchAnalyticsUsers(),
            ]);
          }}
          disabled={loading || usersRefreshing}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw
            size={16}
            className={loading || usersRefreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading user information...
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm font-medium text-red-700">{error}</p>

          <button
            type="button"
            onClick={fetchUsers}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* User summary cards */}
      <>
        
          {!analyticsLoading && !analyticsError && (
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              <SummaryCard
                title="Total Registered Users"
                value={analyticsTotalUsers}
                icon={Users}
                description="All registered accounts"
              />

              <SummaryCard
                title="Active Users"
                value={activeUsers}
                icon={UserCheck}
                description="Currently active accounts"
              />

              <SummaryCard
                title="Inactive Users"
                value={inactiveUsers}
                icon={UserX}
                description="Deactivated accounts"
              />

              <SummaryCard
                title="Verified Emails"
                value={verifiedUsers}
                icon={MailCheck}
                description="Email addresses verified"
              />

              <SummaryCard
                title="Unverified Emails"
                value={unverifiedUsers}
                icon={MailWarning}
                description="Awaiting email verification"
              />

              <SummaryCard
                title="Locked Accounts"
                value={lockedUsers}
                icon={LockKeyhole}
                description="Currently locked accounts"
              />
            </div>
          )}

          {analyticsLoading && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Loading user analytics...
            </div>
          )}

          {!analyticsLoading && analyticsError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm font-medium text-red-700">
                {analyticsError}
              </p>
            </div>
          )}

          {!analyticsLoading && !analyticsError && (

            <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2"> 
              {/* Monthly Registration Growth */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div>
                    <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Monthly Registrations
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                    Track how many new users register each month.
                    </p>
                </div>

                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label
                    htmlFor="analytics-date-range"
                    className="text-sm font-medium text-slate-600"
                  >
                    Registration period
                  </label>

                  <select
                    id="analytics-date-range"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="rounded-lg border w-full sm:w-auto border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1F7A3F]"
                  >
                    <option value="30">Last 30 days</option>
                    <option value="3">Last 3 months</option>
                    <option value="6">Last 6 months</option>
                    <option value="12">Last 12 months</option>
                    <option value="all">All time</option>
                  </select>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-[#E7ECEF]/60 p-4">
                      <p className="text-sm text-slate-500">
                          Total registrations
                      </p>
                      <p className="mt-1 text-2xl font-bold text-[#0B3C5D]">
                          {registrationMonths
                          .reduce((total, item) => total + item.count, 0)
                          .toLocaleString()}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#F0FDF4] p-4">
                    <p className="text-sm text-slate-500">
                        Latest month
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#1F7A3F]">
                        {latestMonth ? latestMonth.count.toLocaleString() : "0"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {latestMonth?.label || "No data available"}
                    </p>
                    </div>

                    <div className="rounded-lg bg-[#EFF6FF] p-4">
                    <p className="text-sm text-slate-500">
                        Month-over-month growth
                    </p>
                    <p
                        className={`mt-1 text-2xl font-bold ${
                        monthlyGrowth === null
                            ? "text-slate-500"
                            : monthlyGrowth >= 0
                            ? "text-[#1F7A3F]"
                            : "text-red-600"
                        }`}
                    >
                        {monthlyGrowth === null
                        ? "—"
                        : `${monthlyGrowth > 0 ? "+" : ""}${monthlyGrowth.toFixed(1)}%`}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {monthlyGrowth !== null
                        ? `${latestCompletedMonthLabel} vs ${previousCompletedMonthLabel} · Platform-wide`
                        : "Not enough completed monthly data"}
                    </p>
                    </div>
                </div>

                

                {monthlyChartPoints.length > 0 ? (
                    <div className="mt-8 max-w-full overflow-x-auto overscroll-x-contain">
                    <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        className="h-auto w-full min-w-125"
                        role="img"
                        aria-label="Monthly user registrations line chart"
                    >
                        {Array.from({ length: 4 }).map((_, index) => {
                        const y =
                            chartPadding.top +
                            index *
                            ((chartHeight -
                                chartPadding.top -
                                chartPadding.bottom) /
                                3);

                        return (
                            <line
                            key={index}
                            x1={chartPadding.left}
                            y1={y}
                            x2={chartWidth - chartPadding.right}
                            y2={y}
                            stroke="#E2E8F0"
                            strokeDasharray="4 4"
                            />
                        );
                        })}

                        {monthlyChartPoints.length > 1 && (
                        <polyline
                            points={monthlyChartPoints
                            .map((point) => `${point.x},${point.y}`)
                            .join(" ")}
                            fill="none"
                            stroke="#0B3C5D"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        )}

                        {monthlyChartPoints.map((point) => (
                        <g key={point.month}>
                            <title>
                            {`${point.label}: ${point.count} new registrations`}
                            </title>
                            <circle
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            fill="#0B3C5D"
                            stroke="white"
                            strokeWidth="2"
                            />
                            <text
                            x={point.x}
                            y={point.y - 14}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                            fill="#0B3C5D"
                            >
                            {point.count}
                            </text>
                            <text
                            x={point.x}
                            y={chartHeight - 10}
                            textAnchor="middle"
                            fontSize="11"
                            fill="#64748B"
                            >
                            {point.label}
                            </text>
                        </g>
                        ))}
                    </svg>
                    </div>
                ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                    No registration data available.
                    </p>
                )}
              </div>



              
              {/* Cumulative User Growth */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div>
                    <h2 className="text-lg font-semibold text-[#0B3C5D]">
                      Cumulative User Growth
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Track the total number of registered users over time.
                    </p>
                  </div>

                  <div className="mt-5 rounded-lg bg-[#F0FDF4] p-4">
                    <p className="text-sm text-slate-500">
                      Total registered users
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#1F7A3F]">
                      {cumulativeRegistrations.length > 0
                        ? cumulativeRegistrations[
                            cumulativeRegistrations.length - 1
                          ].total.toLocaleString()
                        : "0"}
                    </p>
                  </div>

                  {cumulativeChartPoints.length > 0 ? (
                    <div className="mt-8 max-w-full overflow-x-auto overscroll-x-contain">
                      <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        className="h-auto w-full min-w-125"
                        role="img"
                        aria-label="Cumulative registered users growth chart"
                      >
                        {Array.from({ length: 4 }).map((_, index) => {
                          const y =
                            chartPadding.top +
                            index *
                              ((chartHeight -
                                chartPadding.top -
                                chartPadding.bottom) /
                                3);

                          return (
                            <line
                              key={index}
                              x1={chartPadding.left}
                              y1={y}
                              x2={chartWidth - chartPadding.right}
                              y2={y}
                              stroke="#E2E8F0"
                              strokeDasharray="4 4"
                            />
                          );
                        })}

                        {cumulativeChartPoints.length > 1 && (
                          <>
                            <polygon
                              points={[
                                `${cumulativeChartPoints[0].x},${
                                  chartHeight - chartPadding.bottom
                                }`,
                                ...cumulativeChartPoints.map(
                                  (point) => `${point.x},${point.y}`
                                ),
                                `${cumulativeChartPoints[
                                  cumulativeChartPoints.length - 1
                                ].x},${chartHeight - chartPadding.bottom}`,
                              ].join(" ")}
                              fill="#1F7A3F"
                              opacity="0.10"
                            />

                            <polyline
                              points={cumulativeChartPoints
                                .map((point) => `${point.x},${point.y}`)
                                .join(" ")}
                              fill="none"
                              stroke="#1F7A3F"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        )}

                        {cumulativeChartPoints.map((point) => (
                          <g key={point.month}>
                            <title>
                              {`${point.label}: ${point.total} total registered users`}
                            </title>
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r="4"
                              fill="#1F7A3F"
                              stroke="white"
                              strokeWidth="2"
                            />
                            <text
                              x={point.x}
                              y={point.y - 14}
                              textAnchor="middle"
                              fontSize="12"
                              fontWeight="600"
                              fill="#1F7A3F"
                            >
                              {point.total}
                            </text>
                            <text
                              x={point.x}
                              y={chartHeight - 10}
                              textAnchor="middle"
                              fontSize="11"
                              fill="#64748B"
                            >
                              {point.label}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                      No registration data available.
                    </p>
                  )}
              </div>

            </div>
          )}

          
          {/* Registered Users */}
          {!loading && !error && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-4 sm:p-6">
                  <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Registered Users
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {totalUsers.toLocaleString()} registered users found.
                  </p>

                    
                    
                  <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                          if (e.key === "Enter") {
                              setCurrentPage(1);
                              setSearch(searchInput);
                          }
                      }}
                      placeholder="Search by name, email or phone..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/10 lg:max-w-md"
                    />

                    <select
                      value={accountFilter}
                      onChange={(e) => {
                          setCurrentPage(1);
                          setAccountFilter(e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-[#1F7A3F] lg:w-48"
                    >
                      <option value="all">All Accounts</option>
                      <option value="active">Active Accounts</option>
                      <option value="inactive">Inactive Accounts</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                          setCurrentPage(1);
                          setSearch(searchInput);
                      }}
                      disabled={loading}
                      className="w-full rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#082f49] disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto"
                    >
                      Search
                    </button>
                  </div>


                </div>

                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                    <table className="w-full min-w-225 text-left">
                    <thead className="bg-slate-50">
                        <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-4">User</th>
                        <th className="px-5 py-4">State</th>
                        <th className="px-5 py-4">Account Status</th>
                        <th className="px-5 py-4">Email Verification</th>
                        <th className="px-5 py-4">Date Joined</th>
                        </tr>
                    </thead>

                    <tbody>
                      {usersRefreshing ? (
                          <tr>
                              <td colSpan="5" className="px-5 py-10 text-center text-sm text-slate-500">
                                  Loading users...
                              </td>
                          </tr>
                      ) : (
                        users.map((user) => (
                          <tr key={user.id} className="text-sm hover:bg-slate-50">
                            <td className="px-5 py-4">
                              <p className="font-medium text-slate-800">
                                {user.full_name ||
                                `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
                                "Unnamed User"}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {user.email}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {user.state || "—"}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                  user.is_active
                                      ? "bg-green-50 text-green-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                              >
                                  {user.is_active ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                  user.email_verified
                                      ? "bg-blue-50 text-blue-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                              >
                                  {user.email_verified ? "Verified" : "Unverified"}
                              </span>
                            </td>

                            <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                              {user.created_at
                                  ? new Date(user.created_at).toLocaleDateString("en-NG", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                  })
                                  : "—"}
                            </td>
                          </tr>
                        )
                      ))}

                      {!usersRefreshing && users.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-10 text-center text-sm text-slate-500"
                          >
                            No registered users found.
                          </td>
                        </tr>
                    
                      )}
                    </tbody>
                    
                    </table>

                </div>

                {totalUsers > 0 && (
                  <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">
                      Showing {(currentPage - 1) * usersPerPage + 1}–
                      {Math.min(currentPage * usersPerPage, totalUsers)} of{" "}
                      {totalUsers.toLocaleString()} users
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) => Math.max(page - 1, 1))
                        }
                        disabled={currentPage === 1 || loading}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>

                      <span className="text-sm text-slate-600">
                        Page {currentPage} of {totalPages}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) => Math.min(page + 1, totalPages))
                        }
                        disabled={currentPage === totalPages || loading}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
            </div>
          )}

      </>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{title}</p>

          <p className="mt-3 text-2xl font-bold text-[#0B3C5D]">
            {value.toLocaleString()}
          </p>
        </div>

        <div className="rounded-lg bg-[#E7ECEF] p-3 text-[#0B3C5D]">
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default SuperAdminUsers;
