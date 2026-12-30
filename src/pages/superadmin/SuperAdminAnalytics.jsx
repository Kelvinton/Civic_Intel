import { useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";


function SuperAdminAnalytics() {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [filters, setFilters] = useState({
      publishers: [],
      sectors: [],
    });

    const [selectedSector, setSelectedSector] = useState("");
    const [selectedPublisher, setSelectedPublisher] = useState("");

    const [selectedBucket, setSelectedBucket] = useState("week");

    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const [appliedDateFrom, setAppliedDateFrom] = useState("");
    const [appliedDateTo, setAppliedDateTo] = useState("");

    const [dateError, setDateError] = useState("");

    useEffect(() => {
      let ignore = false;
        const fetchAnalytics = async () => {
            try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams();
            params.append("bucket", selectedBucket);

            if (selectedSector) {
              params.append("sector", selectedSector);
            }

            if (selectedPublisher) {
              params.append("publisher", selectedPublisher);
            }

            if (appliedDateFrom) {
              params.append("date_from", appliedDateFrom);
            }

            if (appliedDateTo) {
              params.append("date_to", appliedDateTo);
            }

            const queryString = params.toString();

            const response = await apiRequest(
              `/analytics/summary${queryString ? `?${queryString}` : ""}`
            );

            if (!ignore) {
              setAnalytics(response);
            }
            } catch (err) {
              if (!ignore) {
                console.error("Failed to fetch platform analytics:", err);
                setError("Unable to load platform analytics. Please try again.");
              }
            } finally {
              if (!ignore) {
                setLoading(false);
              }
            }
        };


        fetchAnalytics();

        return () => {
          ignore = true;
        };

    }, [
      selectedSector,
      selectedPublisher,
      selectedBucket,
      appliedDateFrom,
      appliedDateTo,
    ]);

    useEffect(() => {
      const fetchFilters = async () => {
        try {
          const response = await apiRequest("/analytics/filters");

          setFilters({
            publishers: response.publishers || [],
            sectors: response.sectors || [],
          });
        } catch (err) {
          console.error("Failed to fetch analytics filters:", err);
        }
      };

      fetchFilters();
    }, []);

    const activityBuckets = analytics?.activity?.buckets ?? [];
    

    const maxActivityValue = Math.max(
      ...activityBuckets.map((bucket) =>
        Math.max(
          Number(bucket.ingested) || 0,
          Number(bucket.published) || 0
        )
      ),
      1
    );

    

    return (
      <div className="space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold text-[#0B3C5D]">
            Platform Analytics
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor CivicIntel's overall performance, platform activity,
            and data contributions across the platform.
          </p>

          {analytics && (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
              <p>
                Scope: <span className="font-medium text-[#0B3C5D]">
                 {analytics.scope}
                </span>
              </p>

                  <p>
                    Reporting Period:{" "}
                    <span className="font-medium text-[#0B3C5D]">
                      {new Date(`${analytics.date_from}T00:00:00`).toLocaleDateString()} –{" "}
                      {new Date(`${analytics.date_to}T00:00:00`).toLocaleDateString()}
                    </span>
                  </p>

                  <p>
                    Generated:{" "}
                    <span className="font-medium text-[#0B3C5D]">
                      {new Date(analytics.generated_at).toLocaleString()}
                    </span>
                  </p>
            </div>
          )}

          {/* Analytics Filters */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Filter by Sector
                  </label>

                  <select
                    value={selectedSector}
                    onChange={(e) => setSelectedSector(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                  >
                    <option value="">All Sectors</option>

                    {filters.sectors.map((sector) => (
                      <option key={sector} value={sector}>
                        {sector.charAt(0).toUpperCase() + sector.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Filter by Publisher
                  </label>

                  <select
                    value={selectedPublisher}
                    onChange={(e) => setSelectedPublisher(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                  >
                    <option value="">All Publishers</option>

                    {filters.publishers.map((publisher) => (
                      <option key={publisher} value={publisher}>
                        {publisher}
                      </option>
                    ))}
                  </select>
                </div>
          </div>

          {/* Date Range Filters */}
          <div className="mt-4 ">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Start Date
                    </label>

                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      End Date
                    </label>

                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                    />
                  </div>

                </div>

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDateError("");

                      if (dateFrom && dateTo && dateFrom > dateTo) {
                        setDateError("Start date cannot be later than end date.");
                        return;
                      }

                      setAppliedDateFrom(dateFrom);
                      setAppliedDateTo(dateTo);
                    }}
                    className="rounded-lg bg-[#0B3C5D] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#082f49]"
                  >
                    Apply Filters
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSector("");
                      setSelectedPublisher("");
                      setSelectedBucket("week");
                      setDateFrom("");
                      setDateTo("");
                      setAppliedDateFrom("");
                      setAppliedDateTo("");
                      setDateError("");
                    }}
                    className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                  >
                    Reset Filters
                  </button>
                </div>

                {dateError && (
                  <p className="mt-2 text-sm text-red-500">
                    {dateError}
                  </p>
                )}
          </div>
                
        </div>

        {/* Analytics Content */}
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">

          {error && analytics && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-medium text-red-700">
                Unable to refresh analytics. Showing previously loaded data.
              </p>
            </div>
          )}
                          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Platform Overview
            </h2>

            {loading && analytics && (
              <span className="flex items-center gap-2 text-xs font-medium text-gray-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#1F7A3F]" />
                Updating analytics...
              </span>
            )}
          </div>

                {error && !analytics ? (
                  <p className="mt-4 text-sm text-red-500">
                    {error}
                  </p>
                ) : !analytics ? (
                  <p className="mt-4 text-sm text-gray-500">
                    Loading platform analytics...
                  </p>
                ) : (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Datasets Ingested</p>
                      <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                        {analytics.activity.total_ingested}
                      </h3>
                    </div>

                    <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Datasets Published</p>
                      <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                        {analytics.activity.total_published}
                      </h3>
                    </div>

                    <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">                           
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Publication Rate</p>
                      <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#1F7A3F]">
                        {analytics.activity.published_percent}%
                      </h3>
                    </div>

                    <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Open Conflicts</p>
                      <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                        {analytics.conflicts.open}
                     </h3>
                    </div>
                  </div>
                )}

                {analytics && (
                  <>
                    {/* Weekly Activity */}
                    <div className="mt-10">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <label
                          htmlFor="activity-bucket"
                          className="text-sm font-medium text-gray-700"
                        >
                          Activity Interval
                        </label>

                        <select
                          id="activity-bucket"
                          value={selectedBucket}
                          onChange={(e) => setSelectedBucket(e.target.value)}
                          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm outline-none focus:border-[#0B3C5D]"
                        >
                          <option value="day">Daily</option>
                          <option value="week">Weekly</option>
                          <option value="month">Monthly</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-lg font-semibold text-[#0B3C5D]">
                          {selectedBucket === "day"
                            ? "Daily Activity"
                            : selectedBucket === "month"
                              ? "Monthly Activity"
                              : "Weekly Activity"}
                        </h3>

                        <span className="rounded-full bg-[#0B3C5D]/5 px-3 py-1 text-xs font-semibold text-[#0B3C5D]">
                          {selectedBucket.toUpperCase()} VIEW
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        Datasets ingested and published over time.
                      </p>


                      {activityBuckets.length > 0 ? (
                        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 bg-gray-50/70 p-5">
                        <div
                          className={`flex items-end gap-5 ${
                            selectedBucket === "day" || activityBuckets.length > 12
                              ? "min-w-max"
                              : "w-full"
                          }`}
                        >
                          {activityBuckets.map((bucket) => (
                            <div
                              key={bucket.start}
                              className={`flex flex-col items-center ${
                                selectedBucket === "day" || activityBuckets.length > 12
                                  ? "w-16 shrink-0"
                                  : "min-w-0 flex-1"
                              }`}
                            >
                              <div className="mb-3 flex h-48 w-full items-end justify-center gap-2 border-b border-gray-300">
                                <div className="flex h-full flex-col items-center justify-end gap-1">
                                  {(Number(bucket.ingested) || 0) > 0 && (
                        <span className="text-xs font-medium text-[#0B3C5D]">
                          {bucket.ingested}
                        </span>
                      )}
                                  <div
                                    className="w-5 rounded-t-md bg-linear-to-t from-[#0B3C5D] to-[#3983A5] shadow-sm transition-all duration-500 hover:brightness-110"
                                    style={{
                                      height: `${((Number(bucket.ingested) || 0) / maxActivityValue) * 150}px`,
                                    }}
                                    title={`${bucket.ingested} datasets ingested`}
                                  />
                                </div>

                                <div className="flex h-full flex-col items-center justify-end gap-1">
                                  {(Number(bucket.published) || 0) > 0 && (
                        <span className="text-xs font-medium text-[#1F7A3F]">
                          {bucket.published}
                        </span>
                      )}
                                  <div
                                    className="w-5 rounded-t-md bg-linear-to-t from-[#1F7A3F] to-[#65B982] shadow-sm transition-all duration-500 hover:brightness-110"
                                    style={{
                                      height: `${((Number(bucket.published) || 0) / maxActivityValue) * 150}px`,
                                    }}
                                    title={`${bucket.published} datasets published`}
                                  />
                                </div>
                              </div>

                              <span className="mt-3 text-center text-xs text-gray-500">
                                {bucket.label}
                              </span>
                            </div>
                          ))}
                        </div>
                        </div>
                      ) : (
                        <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                          <p className="text-base font-semibold text-[#0B3C5D]">
                            No activity recorded
                          </p>
                          <p className="mt-2 text-sm text-gray-500">
                            No datasets were ingested or published during this period.
                          </p>
                        </div>
                      )}

                      <div className="mt-6 flex flex-wrap gap-5 text-xs text-gray-600">
                        <div className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-full bg-[#0B3C5D]" />
                          Datasets Ingested
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-full bg-[#1F7A3F]" />
                          Datasets Published
                        </div>
                      </div>
                    </div>

                    {/* Conflict Analytics */}
                    <div className="mt-10 border-t border-gray-200 pt-8">
                      <h3 className="text-lg font-semibold text-[#0B3C5D]">
                        Conflict Analytics
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        Monitor data conflicts and their resolution across the platform.
                      </p>

                      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Datasets with Conflicts</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                            {analytics.conflicts.datasets_with_conflicts}
                          </h4>
                        </div>

                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Conflicts Detected</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                            {analytics.conflicts.detected}
                          </h4>
                        </div>

                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Conflicts Resolved</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                            {analytics.conflicts.resolved}
                          </h4>
                        </div>

                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Open Conflicts</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                            {analytics.conflicts.open}
                          </h4>
                        </div>

                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Resolution Rate</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#1F7A3F]">
                            {Number(analytics.conflicts.resolved_percent).toFixed(1)}%
                          </h4>
                        </div>

                        <div className="group rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Average Resolution Time</p>
                          <h4 className="mt-3 text-3xl font-bold tracking-tight text-[#0B3C5D]">
                            {analytics.conflicts.average_resolution_label}
                          </h4>
                        </div>
                      </div>
                    </div>
                  </>
                )}
        </div>
      </div>
    );
}

export default SuperAdminAnalytics;
