
import { useEffect, useState } from "react";
import {
  apiRequest,
  getReportFile,
} from "../../api/api.js";
import {
  CalendarDays,
  RefreshCw,
  Download,
  Eye,
  FileDown,
  Filter,
  ChevronDown,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";



function AdminAnalytics() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState("Newest first");
  const [reports, setReports] = useState([]);
  const [reportsTotal, setReportsTotal] = useState(0);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState("");
  const [reportTypes, setReportTypes] = useState([]);
  const [reportTypesLoading, setReportTypesLoading] = useState(true);

  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [activeReportAction, setActiveReportAction] = useState(null);

  const [generationForm, setGenerationForm] = useState({
    report_type: "",
    format: "pdf",
    date_from: "",
    date_to: "",
    sector: "",
    publisher: "",
  });

  const [generatingReport, setGeneratingReport] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [availableFilters, setAvailableFilters] = useState({
    publishers: [],
    sectors: [],
  });
  const [selectedSector, setSelectedSector] = useState("");
  const [selectedPublisher, setSelectedPublisher] = useState("");
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  // Load the available publishers and sectors used to filter the analytics dashboard.
  useEffect(() => {
    let isMounted = true;

    const loadFilters = async () => {
        try {
        const data = await apiRequest("/analytics/filters");

        if (isMounted) {
            setAvailableFilters({
            publishers: data.publishers || [],
            sectors: data.sectors || [],
            });
        }
        } catch (error) {
        console.error("Unable to load analytics filters:", error);
        }
    };

    loadFilters();

    return () => {
        isMounted = false;
    };
  }, []);


  // Fetch analytics summary data using the currently selected sector and publisher filters.
  useEffect(() => {
    let isMounted = true;

    const loadSummary = async () => {
        try {
        setSummaryLoading(true);
        setSummaryError("");

        const params = new URLSearchParams();

        if (selectedSector) {
            params.append("sector", selectedSector);
        }

        if (selectedPublisher) {
            params.append("publisher", selectedPublisher);
        }

        const query = params.toString();

        const data = await apiRequest(
            `/analytics/summary${query ? `?${query}` : ""}`
        );

        if (isMounted) {
            setAnalyticsSummary(data);
        }
        } catch (error) {
        console.error("Unable to load analytics summary:", error);

        if (isMounted) {
            setSummaryError("Unable to load analytics data.");
        }
        } finally {
        if (isMounted) {
            setSummaryLoading(false);
        }
        }
    };

    loadSummary();

    return () => {
        isMounted = false;
    };
  }, [selectedSector, selectedPublisher]);

  useEffect(() => {
    let isMounted = true;

    const loadReports = async () => {
      try {
        setReportsLoading(true);
        setReportsError("");

        const data = await apiRequest("/analytics/reports");

        if (isMounted) {
          setReports(data.items || []);
          setReportsTotal(data.total || 0);
        }
      } catch (error) {
        console.error("Unable to load reports:", error);

        if (isMounted) {
          setReportsError("Unable to load reports.");
        }
      } finally {
        if (isMounted) {
          setReportsLoading(false);
        }
      }
    };

    loadReports();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadReportTypes = async () => {
      try {
        const data = await apiRequest("/analytics/report-types");

        if (isMounted) {
          setReportTypes(data.types || []);
        }
      } catch (error) {
        console.error("Unable to load report types:", error);
      } finally {
        if (isMounted) {
          setReportTypesLoading(false);
        }
      }
    };

    loadReportTypes();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter reports by name and category, then sort them by generation date.
  const filteredReports = reports
  .filter((report) =>
    (report.name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  )
  .filter(
    (report) =>
      category === "All categories" || report.category === category
  )
  .sort((a, b) =>
    sort === "Newest first"
      ? new Date(b.generated_at) - new Date(a.generated_at)
      : new Date(a.generated_at) - new Date(b.generated_at)
  );

  // Read the activity buckets from the analytics response; use an empty array if unavailable.
  const activityData = analyticsSummary?.activity?.buckets || [];

    // Validate the report settings, build the request payload, generate the report,
    // then refresh the report list and reset the form after a successful response.
    const handleGenerateReport = async () => {
        if (!generationForm.report_type) {
            setGenerationError("Please select a report type.");
            return;
        }

        if (
            generationForm.date_from &&
            generationForm.date_to &&
            generationForm.date_from > generationForm.date_to
        ) {
            setGenerationError("The start date cannot be after the end date.");
            return;
        }

        try {
            setGeneratingReport(true);
            setGenerationError("");

            const payload = {
            report_type: generationForm.report_type,
            format: generationForm.format,
            };

            if (generationForm.date_from) {
            payload.date_from = generationForm.date_from;
            }

            if (generationForm.date_to) {
            payload.date_to = generationForm.date_to;
            }

            if (generationForm.sector) {
            payload.sector = generationForm.sector;
            }

            if (generationForm.publisher) {
            payload.publisher = generationForm.publisher;
            }

            await apiRequest("/analytics/reports", {
            method: "POST",
            body: JSON.stringify(payload),
            });

            // Reload the Report Library
            const data = await apiRequest("/analytics/reports");

            setReports(data.items || []);
            setReportsTotal(data.total || 0);

            setShowGenerateForm(false);

            setGenerationForm({
            report_type: "",
            format: "pdf",
            date_from: "",
            date_to: "",
            sector: "",
            publisher: "",
            });
        } catch (error) {
            console.error("Unable to generate report:", error);
            setGenerationError(
            error.message || "Unable to generate report. Please try again."
            );
        } finally {
            setGeneratingReport(false);
        }
    };


    // Fetch the report as a file, open it in a new browser tab,
    // and revoke the temporary object URL after use.
    const handleViewReport = async (report) => {
        try {
            setActiveReportAction(`${report.id}-view`);

            const blob = await getReportFile(report.id, true);
            const fileUrl = URL.createObjectURL(blob);

            window.open(fileUrl, "_blank");

            setTimeout(() => {
            URL.revokeObjectURL(fileUrl);
            }, 60000);
        } catch (error) {
            console.error("Unable to view report:", error);
            alert(error.message || "Unable to open report.");
        } finally {
            setActiveReportAction(null);
        }
    };

    // Fetch the report file, create a temporary download link,
    // trigger the browser download, and clean up the temporary resources.
    const handleDownloadReport = async (report) => {
        try {
            setActiveReportAction(`${report.id}-download`);

            const blob = await getReportFile(report.id, false);
            const fileUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = fileUrl;
            link.download =
            report.file_name || report.name || "civicintel-report";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(fileUrl);
        } catch (error) {
            console.error("Unable to download report:", error);
            alert(error.message || "Unable to download report.");
        } finally {
            setActiveReportAction(null);
        }
    };

  return (
    <div className="min-w-0 space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B3C5D] sm:text-3xl">
            Analytics
          </h1>
          <p className="mt-1 max-w-md text-sm text-gray-500">
            Track performance, publishing activities and quality in one place.
          </p>
        </div>

        <button
          type="button"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#0B3C5D] bg-white px-5 py-3 text-sm font-medium text-[#0B3C5D] transition hover:bg-[#0B3C5D] hover:text-white sm:w-auto"
        >
          <Download size={16} />
          Export Data
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:w-auto">
          <button className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B3C5D] w-full sm:w-auto">
            <CalendarDays size={17} />
            Sep 1 – Sep 30, 2025
            <ChevronDown size={15} />
          </button>

          <select
            value={selectedSector}
            onChange={(event) => setSelectedSector(event.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B3C5D] outline-none sm:w-auto"
            >
            <option value="">All sectors</option>

            {availableFilters.sectors.map((sector) => (
                <option key={sector} value={sector}>
                {sector}
                </option>
            ))}
            </select>

          <select
            value={selectedPublisher}
            onChange={(event) => setSelectedPublisher(event.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B3C5D] outline-none sm:w-auto"
            >
            <option value="">All publishers</option>

            {availableFilters.publishers.map((publisher) => (
                <option key={publisher} value={publisher}>
                {publisher}
                </option>
            ))}
            </select>
        </div>

        <p className="flex items-center gap-2 text-xs text-gray-500">
          <RefreshCw size={13} />
          Updated Sep 30, 2025 · 09:41
        </p>
      </div>

      {/* Activity and conflict summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_0.95fr]">
        {/* Ingestion activity */}
        <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#102F43] sm:text-xl">
                Ingestion & Publishing Activity
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Dataset volume throughout September
              </p>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B3C5D]" />
                Ingested
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#218348]" />
                Published
              </span>
            </div>
          </div>

         <div className="mt-7 h-56 w-full min-w-0">
           {summaryLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
                Loading activity data...
            </div>
            ) : summaryError ? (
            <div className="flex h-full items-center justify-center text-sm text-red-500">
                {summaryError}
            </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                data={activityData}
                margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                barGap={6}
                >
                <CartesianGrid vertical={false} stroke="#E8EDF0" />

                <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#59636B", fontSize: 11 }}
                    dy={8}
                />

                <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#59636B", fontSize: 11 }}
                />

                <Tooltip />

                <Bar
                    dataKey="ingested"
                    fill="#0B3C5D"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                />

                <Bar
                    dataKey="published"
                    fill="#218348"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                />
                </BarChart>
            </ResponsiveContainer>
            )}
          </div>

          <p className="mt-4 text-xs font-medium text-green-800">
            {summaryLoading
                ? "Loading activity..."
                : summaryError
                ? summaryError
                : `${Number(
                    analyticsSummary?.activity?.published_percent || 0
                    ).toFixed(1)}% of ingested datasets published during this period`}
          </p>
        </section>

        {/* Conflict resolution */}
        <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-[#102F43] sm:text-xl">
          Conflict Resolution
        </h2>

        <p className="mt-1 text-xs text-gray-500">
            {summaryLoading
            ? "Loading conflict data..."
            : summaryError
                ? summaryError
                : `${analyticsSummary?.conflicts?.detected ?? 0} conflicts identified this period`}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-5 min-[400px]:flex-row">
            <div
            className="flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
            style={{
                background: `conic-gradient(#218348 0% ${
                analyticsSummary?.conflicts?.resolved_percent ?? 0
                }%, #E7ECEF ${
                analyticsSummary?.conflicts?.resolved_percent ?? 0
                }% 100%)`,
            }}
            >
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-2xl font-bold text-[#0B3C5D]">
                {summaryLoading
                    ? "..."
                    : `${Number(
                        analyticsSummary?.conflicts?.resolved_percent ?? 0
                    ).toFixed(1)}%`}
                </span>
                <span className="text-xs text-gray-500">resolved</span>
            </div>
            </div>

            <div className="flex gap-8 space-y-0 text-xs text-gray-600 min-[400px]:block min-[400px]:space-y-5">
            <div>
                <p className="mb-1 text-sm font-medium text-[#0B3C5D]">
                {summaryLoading
                    ? "..."
                    : analyticsSummary?.conflicts?.resolved ?? 0}
                </p>
                <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#218348]" />
                Resolved
                </p>
            </div>

            <div>
                <p className="mb-1 text-sm font-medium text-[#0B3C5D]">
                {summaryLoading
                    ? "..."
                    : analyticsSummary?.conflicts?.open ?? 0}
                </p>
                <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B3C5D]" />
                Open conflicts
                </p>
            </div>
            </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
            <span>
            Avg. resolution:{" "}
            {summaryLoading
                ? "..."
                : analyticsSummary?.conflicts?.average_resolution_label || "N/A"}
            </span>
            <span className="text-[#0B3C5D]">Conflict summary</span>
        </div>
        </section>
      </div>

      {/* Report library */}
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-semibold text-[#102F43] sm:text-xl">
                  Report Library
                </h2>

                <span className="rounded-full bg-[#E7ECEF] px-3 py-1 text-xs text-[#0B3C5D]">
                    {reportsLoading ? "Loading..." : `${reportsTotal} reports`}
                </span>

                <button
                    type="button"
                    onClick={() => {
                    setShowGenerateForm(true);
                    setGenerationError("");
                    }}
                    className="rounded-full bg-[#0B3C5D] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#082D46]"
                >
                    + Generate Report
                </button>
                </div>
            <p className="text-xs text-gray-500">
              Reports for the selected period
            </p>
          </div>

          {showGenerateForm && (
            <div className="mt-6 rounded-2xl border border-gray-200 bg-[#F8FAFC] p-4 sm:p-5">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#0B3C5D] sm:text-lg">
                    Generate a Report
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Choose a report type, format and optional filters.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGenerateForm(false)}
                  className="text-sm text-gray-500 hover:text-gray-800"
                >
                  Cancel
                </button>
              </div>

              {reportTypesLoading ? (
                <p className="text-sm text-gray-500">Loading report types...</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      Report type
                    </label>

                    <select
                      value={generationForm.report_type}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          report_type: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    >
                      <option value="">Select a report</option>

                      {reportTypes.map((type) => (
                        <option key={type.key} value={type.key}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      File format
                    </label>

                    <select
                      value={generationForm.format}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          format: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    >
                      {(reportTypes.find(
                        (type) => type.key === generationForm.report_type
                      )?.formats || ["pdf", "csv", "xlsx"]).map((format) => (
                        <option key={format} value={format}>
                          {format.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      Start date (optional)
                    </label>

                    <input
                      type="date"
                      value={generationForm.date_from}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          date_from: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      End date (optional)
                    </label>

                    <input
                      type="date"
                      value={generationForm.date_to}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          date_to: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      Sector (optional)
                    </label>

                    <select
                      value={generationForm.sector}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          sector: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    >
                      <option value="">All sectors</option>

                      {availableFilters.sectors.map((sector) => (
                        <option key={sector} value={sector}>
                          {sector}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#0B3C5D]">
                      Publisher (optional)
                    </label>

                    <select
                      value={generationForm.publisher}
                      onChange={(event) =>
                        setGenerationForm((prev) => ({
                          ...prev,
                          publisher: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none"
                    >
                      <option value="">All publishers</option>

                      {availableFilters.publishers.map((publisher) => (
                        <option key={publisher} value={publisher}>
                          {publisher}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {generationError && (
                <p className="mt-4 wrap-break-word text-xs text-red-600 sm:text-sm">
                  {generationError}
                </p>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleGenerateReport}
                  disabled={generatingReport || !generationForm.report_type}
                  className="w-full rounded-full bg-[#0B3C5D] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#082D46] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Generate Report
                </button>
              </div>
            </div>
          )}

          {/* Search and filters */}
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="flex-1">
              <label className="mb-2 block text-[11px] text-[#0B3C5D] sm:text-xs">
                Search reports
              </label>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reports..."
                className="w-full max-w-md rounded-xl border border-gray-200 bg-[#F8FAFC] px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
              />
            </div>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B3C5D] outline-none lg:w-auto"
            >
              <option>All categories</option>
              <option>Publishing</option>
              <option>Ingestion</option>
              <option>Quality</option>
              <option>Sector analysis</option>
            </select>

            <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B3C5D] lg:w-auto">
              <Filter size={15} />
              Filters
            </button>

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B3C5D] outline-none lg:ml-auto lg:w-auto"
            >
              <option>Newest first</option>
              <option>Oldest first</option>
            </select>
          </div>
        </div>

        {/* Report table */}
        <div className="w-full overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-212.5 text-left">
            <thead className="bg-[#E7ECEF] text-[10px] font-medium uppercase text-[#0B3C5D] sm:text-[11px]">
              <tr>
                <th className="px-5 py-3">Report name</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Sector</th>
                <th className="px-5 py-3">Generated</th>
                <th className="px-5 py-3">File</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {reportsLoading ? (
                <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                    Loading reports...
                    </td>
                </tr>
                ) : reportsError ? (
                <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-red-500">
                    {reportsError}
                    </td>
                </tr>
                ) : filteredReports.map((report) => (
                <tr key={report.id} className="text-xs text-gray-600">
                    <td className="px-3 py-4 sm:px-5">
                    <div className="max-w-40 wrap-break-word text-sm font-semibold text-[#0B3C5D] sm:max-w-none">
                      {report.name}
                    </div>
                    <p className="mt-1 max-w-40 wrap-break-word text-xs sm:max-w-none">
                      {report.publisher || report.generated_by || "CivicIntel"}
                    </p>
                    </td>

                    <td className="px-3 py-4 sm:px-5">{report.category || report.report_type}</td>

                    <td className="px-3 py-4 sm:px-5">{report.sector || "All sectors"}</td>

                    <td className="px-3 py-4 sm:px-5">
                    {report.generated_at
                        ? new Date(report.generated_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-3 py-4 sm:px-5">
                    <span className="font-medium uppercase text-[#0B3C5D]">
                        {report.format || "—"}
                    </span>
                    <p className="mt-1">
                        {report.size_bytes != null
                        ? `${(report.size_bytes / (1024 * 1024)).toFixed(2)} MB`
                        : "—"}
                    </p>
                    </td>

                    <td className="px-3 py-4 sm:px-5">
                    <div className="flex items-center gap-4 whitespace-nowrap">
                        <button
                        type="button"
                        onClick={() => handleViewReport(report)}
                        disabled={activeReportAction !== null}
                        className="flex items-center gap-1 text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                        <Eye size={16} />
                        {activeReportAction === `${report.id}-view`
                            ? "Opening..."
                            : "View"}
                        </button>

                        <button
                        type="button"
                        onClick={() => handleDownloadReport(report)}
                        disabled={activeReportAction !== null}
                        aria-label={`Download ${report.name}`}
                        className="text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                        {activeReportAction === `${report.id}-download` ? (
                            <RefreshCw size={17} className="animate-spin" />
                        ) : (
                            <FileDown size={17} />
                        )}
                        </button>
                    </div>
                    </td>
                </tr>
                ))}

              {!reportsLoading && !reportsError && filteredReports.length === 0 && (
                <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                    No reports match your search.
                    </td>
                </tr>
                )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-gray-200 px-4 py-5 text-xs text-gray-500 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
          <span>Showing {filteredReports.length} of {reportsTotal} reports</span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button disabled className="text-gray-300">
              ‹ Previous
            </button>
            <span className="rounded-lg bg-[#0B3C5D] px-3 py-2 text-white">
              1
            </span>
            <button>2</button>
            <button>3</button>
            <button>4</button>
            <button>5</button>
            <button className="text-[#0B3C5D]">Next ›</button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminAnalytics;
