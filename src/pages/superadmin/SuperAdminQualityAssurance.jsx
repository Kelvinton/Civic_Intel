
import { useEffect, useState } from "react";
import {
  getSourceConflicts,
  flagSourceConflict,
  resolveSourceConflict,
  reopenSourceConflict,
} from "../../api/sourceConflicts.js";

import {
  getPublishedSummary,
  getAllPublishedRecords,
} from "../../api/publishedData.js";

const PAGE_SIZE = 20;

const statusTabs = [
  { value: "unresolved", label: "Unresolved" },
  { value: "flagged", label: "Flagged" },
  { value: "resolved", label: "Resolved" },
];

function SuperAdminQualityAssurance() {
    const [activeStatus, setActiveStatus] = useState("unresolved");
    const [conflicts, setConflicts] = useState([]);
    const [counts, setCounts] = useState({
      unresolved: 0,
      flagged: 0,
      resolved: 0,
    });

    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedConflict, setSelectedConflict] = useState(null);
    const [filterDraft, setFilterDraft] = useState({
      indicator: "",
      state: "",
      year: "",
      dataset_id: "",
    });

    const [appliedFilters, setAppliedFilters] = useState({
      indicator: "",
      state: "",
      year: "",
      dataset_id: "",
    });

    const [actionType, setActionType] = useState(null);
    const [actionNote, setActionNote] = useState("");
    const [selectedDatasetId, setSelectedDatasetId] = useState("");

    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");
    const [actionSuccess, setActionSuccess] = useState("");

    const [publishedSummary, setPublishedSummary] = useState([]);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [summaryError, setSummaryError] = useState("");

    const [coverageSector, setCoverageSector] = useState("all");

    const [publishedRecords, setPublishedRecords] = useState([]);
    const [recordsLoading, setRecordsLoading] = useState(true);
    const [recordsError, setRecordsError] = useState("");

    const [integrityIssueType, setIntegrityIssueType] = useState("all");
    const [integritySector, setIntegritySector] = useState("all");

    const resolvedCount = Number(counts.resolved || 0);

    const totalConflictCount =
      Number(counts.unresolved || 0) +
      Number(counts.flagged || 0) +
      resolvedCount;

    const needsAttentionCount =
      Number(counts.unresolved || 0) +
      Number(counts.flagged || 0);

    const resolutionRate =
      totalConflictCount > 0
        ? Math.round((resolvedCount / totalConflictCount) * 100)
        : 0;

    const [sortBy, setSortBy] = useState("year-desc");

    const sortedConflicts = [...conflicts].sort((a, b) => {
      switch (sortBy) {
        case "indicator":
          return (a.indicator_name || a.indicator_key || "").localeCompare(
            b.indicator_name || b.indicator_key || ""
          );

        case "state":
          return (a.state || "").localeCompare(b.state || "");

        case "year-asc":
          return Number(a.year) - Number(b.year);

        case "year-desc":
          return Number(b.year) - Number(a.year);

        case "sources-desc":
          return (b.sources?.length || 0) - (a.sources?.length || 0);

        default:
          return 0;
      }
    });


    // Refresh the conflict list after an action.
    const refreshConflictList = () => {
        setLoading(true);
        setError("");
        setRefreshKey((previous) => previous + 1);
    };

    // FLAG CONFLICT
    const handleFlagConflict = async () => {
        if (!selectedConflict) return;

        if (!actionNote.trim()) {
        setActionError("Please provide a reason for flagging this conflict.");
        return;
        }

        try {
        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        const updatedConflict = await flagSourceConflict({
            indicator_key: selectedConflict.indicator_key,
            state: selectedConflict.state,
            year: Number(selectedConflict.year),
            note: actionNote.trim(),
        });

        setSelectedConflict(updatedConflict);
        setActionType(null);
        setActionNote("");
        setActionSuccess("Conflict flagged successfully.");

        refreshConflictList();
        } catch (err) {
        setActionError(
            err.message || "Unable to flag this conflict."
        );
        } finally {
        setActionLoading(false);
        }
    };

    // RESOLVE CONFLICT
    const handleResolveConflict = async () => {
        if (!selectedConflict || !selectedDatasetId) {
        setActionError("Please select a source dataset.");
        return;
        }

        const selectedSource = selectedConflict.sources?.find(
        (source) => source.dataset_id === selectedDatasetId
        );

        if (!selectedSource) {
        setActionError("The selected source could not be found.");
        return;
        }

        if (!selectedSource.is_default && !actionNote.trim()) {
        setActionError(
            "A note is required when selecting a non-default source."
        );
        return;
        }

        try {
        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        const payload = {
            indicator_key: selectedConflict.indicator_key,
            state: selectedConflict.state,
            year: Number(selectedConflict.year),
            dataset_id: selectedDatasetId,
        };

        // Only attach a note when one has been provided.
        if (actionNote.trim()) {
            payload.note = actionNote.trim();
        }

        const updatedConflict = await resolveSourceConflict(payload);

        setSelectedConflict(updatedConflict);
        setActionType(null);
        setActionNote("");
        setSelectedDatasetId("");
        setActionSuccess("Conflict resolved successfully.");

        refreshConflictList();
        } catch (err) {
        setActionError(
            err.message || "Unable to resolve this conflict."
        );
        } finally {
        setActionLoading(false);
        }
    };

    // REOPEN CONFLICT
    const handleReopenConflict = async () => {
        if (!selectedConflict) return;

        const confirmed = window.confirm(
        "Reopen this conflict? This will clear the previous decision and flag."
        );

        if (!confirmed) return;

        try {
        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        const updatedConflict = await reopenSourceConflict({
            indicator_key: selectedConflict.indicator_key,
            state: selectedConflict.state,
            year: Number(selectedConflict.year),
        });

        setSelectedConflict(updatedConflict);
        setActionType(null);
        setActionNote("");
        setSelectedDatasetId("");
        setActionSuccess("Conflict reopened successfully.");

        refreshConflictList();
        } catch (err) {
        setActionError(
            err.message || "Unable to reopen this conflict."
        );
        } finally {
        setActionLoading(false);
        }
    };

    // Filter and prepare coverage records for display.
    const publishedCoverageRows = publishedSummary
      .filter(
        (item) =>
          coverageSector === "all" || item.sector === coverageSector
      )
      .map((item) => {
        const total = Number(item.states_total || 0);
        const covered = Number(item.based_on || 0);
        const missing = Math.max(total - covered, 0);

        const coveragePercent =
          total > 0
            ? Math.min((covered / total) * 100, 100)
            : 0;

        return {
          ...item,
          total,
          covered,
          missing,
          coveragePercent,
        };
      })
      .sort((a, b) => b.missing - a.missing);

    
  // Record-level integrity checks

  const missingValueRecords = publishedRecords.filter(
    (record) =>
      record.value === null ||
      record.value === undefined ||
      (typeof record.value === "string" && !record.value.trim())
  );

  const nonNumericValueRecords = publishedRecords.filter(
    (record) =>
      record.value !== null &&
      record.value !== undefined &&
      String(record.value).trim() !== "" &&
      !Number.isFinite(Number(record.value))
  );

  const percentageAnomalyRecords = publishedRecords.filter(
    (record) => {
      const value = Number(record.value);

      return (
        record.unit?.trim() === "%" &&
        record.value !== null &&
        record.value !== undefined &&
        String(record.value).trim() !== "" &&
        Number.isFinite(value) &&
        (value < 0 || value > 100)
      );
    }
  );

  // Identify repeated state + indicator + year combinations.
  const recordKeyCounts = publishedRecords.reduce((map, record) => {
    const key = [
      String(record.state || "").trim().toLowerCase(),
      String(record.indicator_key || "").trim().toLowerCase(),
      String(record.year || "").trim(),
    ].join("|");

    map.set(key, (map.get(key) || 0) + 1);

    return map;
  }, new Map());

  const duplicateRecordGroups = [...recordKeyCounts.values()].filter(
      (count) => count > 1
    ).length;

    const integrityIssueRows = [
      ...missingValueRecords.map((record) => ({
        ...record,
        issue: "Missing value",
      })),
      ...nonNumericValueRecords.map((record) => ({
        ...record,
        issue: "Non-numeric value",
      })),

      ...percentageAnomalyRecords.map((record) => ({
        ...record,
        issue: "Percentage out of range",
      })),
    ];

    const filteredIntegrityIssueRows = integrityIssueRows.filter((record) => {
      const matchesIssueType =
        integrityIssueType === "all" ||
        record.issue === integrityIssueType;

      const matchesSector =
        integritySector === "all" ||
        record.sector === integritySector;

      return matchesIssueType && matchesSector;
    });


    const totalIndicators = publishedCoverageRows.length;

    const completeCoverageCount = publishedCoverageRows.filter(
      (item) => item.total > 0 && item.covered >= item.total
    ).length;

    const incompleteCoverageCount = publishedCoverageRows.filter(
      (item) => item.total > 0 && item.covered < item.total
    ).length;




  useEffect(() => {
    let isActive = true;

    getSourceConflicts({
      status: activeStatus,
      ...appliedFilters,
      limit: PAGE_SIZE,
      offset,
    })
        .then((response) => {
        if (!isActive) return;

        setConflicts(
            Array.isArray(response.items) ? response.items : []
        );

        setCounts(
            response.counts || {
            unresolved: 0,
            flagged: 0,
            resolved: 0,
            }
        );

        setTotal(Number(response.total || 0));
        setError("");
        })
        .catch((err) => {
        if (!isActive) return;

        setError(
            err.message || "Unable to load source conflicts."
        );

        setConflicts([]);
        })
        .finally(() => {
        if (isActive) {
            setLoading(false);
        }
        });

    return () => {
        isActive = false;
    };
  }, [activeStatus, offset, refreshKey, appliedFilters]);

  useEffect(() => {
    let isActive = true;

    getPublishedSummary()
      .then((response) => {
        if (!isActive) return;

        setPublishedSummary(
          Array.isArray(response.items) ? response.items : []
        );
      })
      .catch((err) => {
        if (!isActive) return;

        setSummaryError(
          err.message || "Unable to load published data summary."
        );
      })
      .finally(() => {
        if (isActive) {
          setSummaryLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();

    const sectors = ["health", "education", "governance"];

    Promise.all(
      sectors.map((sector) =>
        getAllPublishedRecords({
          sector,
          limit: 500,
          signal: controller.signal,
        })
      )
    )
      .then((results) => {
        if (!isActive) return;

        setPublishedRecords(results.flat());
      })
      .catch((err) => {
        if (!isActive) return;

        setRecordsError(
          err.message || "Unable to load published records."
        );
      })
      .finally(() => {
        if (isActive) {
          setRecordsLoading(false);
        }
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#0B3C5D]">
          Quality Assurance
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Monitor and review data conflicts across CivicIntel sources.
        </p>
      </div>

      {/* Conflict summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statusTabs.map((tab) => (
          <div
            key={tab.value}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-gray-500">
              {tab.label} Conflicts
            </p>

            <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
              {loading ? "—" : Number(counts[tab.value] || 0).toLocaleString("en-NG")}
            </p>
          </div>
        ))}
      </div>


      {/* Published Indicator Coverage */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Published Indicator Coverage
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Monitor geographical data coverage across published indicators.
            </p>
          </div>

          <select
            value={coverageSector}
            onChange={(event) => setCoverageSector(event.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-[#0B3C5D]"
          >
            <option value="all">All Sectors</option>
            <option value="health">Health</option>
            <option value="education">Education</option>
            <option value="governance">Governance</option>
          </select>
        </div>

        {/* Coverage summary cards */}
        <div className="mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              Total Indicators
            </p>

            <p className="mt-2 text-2xl font-bold text-[#0B3C5D]">
              {summaryLoading ? "—" : totalIndicators.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-green-50 p-4">
            <p className="text-sm text-green-700">
              Complete Coverage
            </p>

            <p className="mt-2 text-2xl font-bold text-green-800">
              {summaryLoading ? "—" : completeCoverageCount.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-amber-50 p-4">
            <p className="text-sm text-amber-700">
              Incomplete Coverage
            </p>

            <p className="mt-2 text-2xl font-bold text-amber-800">
              {summaryLoading ? "—" : incompleteCoverageCount.toLocaleString("en-NG")}
            </p>
          </div>
        </div>

        {/* Coverage table */}
        {summaryLoading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Loading published indicator coverage...
          </p>
        ) : summaryError ? (
          <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {summaryError}
          </p>
        ) : publishedCoverageRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            No published indicators found for this sector.
          </p>
        ) : (
          <div className="mt-6 max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-212.5 text-left">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Indicator",
                    "Sector",
                    "Latest Year",
                    "Geographical Coverage",
                    "Missing",
                    "Average",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {publishedCoverageRows.map((item) => (
                  <tr key={`${item.sector}-${item.indicator_key}`}>
                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold text-gray-800">
                        {item.indicator}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {item.indicator_key}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs capitalize text-gray-600">
                        {item.sector}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {item.year || "—"}
                    </td>

                    <td className="px-4 py-4">
                      <div className="min-w-35">
                        <p className="text-sm font-semibold text-gray-700">
                          {item.covered} / {item.total}
                          <span className="ml-2 text-xs font-normal text-gray-400">
                            ({item.coveragePercent.toFixed(0)}%)
                          </span>
                        </p>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-[#1F7A3F]"
                            style={{
                              width: `${item.coveragePercent}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`text-sm font-semibold ${
                          item.missing > 0
                            ? "text-amber-700"
                            : "text-green-700"
                        }`}
                      >
                        {item.missing}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-700">
                      {item.average == null
                        ? "—"
                        : Number(item.average).toLocaleString("en-NG", {
                            maximumFractionDigits: 2,
                          })}{" "}
                      {item.unit || ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-xs text-gray-400">
          Coverage is based on the latest available year for each indicator.
          Missing counts represent geographies without reported data.
        </p>
      </div>


      {/* Data Integrity Overview */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Data Integrity Overview
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Identify missing, non-numeric and potentially invalid published values.
          </p>
        </div>

        {/* Integrity summary cards */}
        <div className="mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-5">

          <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">Records Scanned</p>
            <p className="mt-2 text-2xl font-bold text-[#0B3C5D]">
              {recordsLoading ? "—" : publishedRecords.length.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Missing Values</p>
            <p className="mt-2 text-2xl font-bold text-amber-800">
              {recordsLoading ? "—" : missingValueRecords.length.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-red-50 p-4">
            <p className="text-sm text-red-700">Non-numeric Values</p>
            <p className="mt-2 text-2xl font-bold text-red-800">
              {recordsLoading ? "—" : nonNumericValueRecords.length.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-orange-50 p-4">
            <p className="text-sm text-orange-700">Percentage Anomalies</p>
            <p className="mt-2 text-2xl font-bold text-orange-800">
              {recordsLoading ? "—" : percentageAnomalyRecords.length.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 p-4">
            <p className="text-sm text-blue-700">Duplicate Figure Groups</p>
            <p className="mt-2 text-2xl font-bold text-blue-800">
              {recordsLoading ? "—" : duplicateRecordGroups.toLocaleString("en-NG")}
            </p>
          </div>

        </div>

        {/* Integrity filters */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Issue Type
            </label>

            <select
              value={integrityIssueType}
              onChange={(event) => setIntegrityIssueType(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All issue types</option>
              <option value="Missing value">Missing value</option>
              <option value="Non-numeric value">Non-numeric value</option>
              <option value="Percentage out of range">
                Percentage out of range
              </option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Sector
            </label>

            <select
              value={integritySector}
              onChange={(event) => setIntegritySector(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All sectors</option>
              <option value="health">Health</option>
              <option value="education">Education</option>
              <option value="governance">Governance</option>
            </select>
          </div>
        </div>

        {/* Loading and errors */}
        {recordsLoading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Checking published records...
          </p>
        ) : recordsError ? (
          <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {recordsError}
          </p>
        ) : integrityIssueRows.length === 0 ? (
          <div className="mt-6 rounded-xl bg-green-50 px-5 py-8 text-center">
            <p className="font-semibold text-green-800">
              No issues detected
            </p>
            <p className="mt-2 text-sm text-green-700">
              The current published records passed the available integrity checks.
            </p>
          </div>
        ) : filteredIntegrityIssueRows.length === 0 ? (
            <div className="mt-6 rounded-xl bg-gray-50 px-5 py-8 text-center">
              <p className="font-semibold text-gray-700">
                No matching records
              </p>

              <p className="mt-2 text-sm text-gray-500">
                No integrity issues match the selected issue type and sector.
              </p>
            </div>
          ) : (
          <>
            <div className="mt-7">
              <h3 className="text-base font-semibold text-[#0B3C5D]">
                Records Requiring Attention
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {filteredIntegrityIssueRows.length.toLocaleString("en-NG")} potential issue(s) identified.
              </p>
            </div>

            <div className="mt-5 max-w-full overflow-x-auto overscroll-x-contain">
              <table className="w-full min-w-237.5 text-left">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Issue",
                      "Indicator",
                      "State",
                      "Year",
                      "Reported Value",
                      "Sector",
                      "Dataset ID",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredIntegrityIssueRows.map((record, index) => (
                    <tr
                      key={`${record.issue}-${record.state}-${record.indicator_key}-${record.year}-${index}`}
                      className="hover:bg-gray-50/70"
                    >
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                          {record.issue}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-sm font-semibold text-gray-800">
                          {record.indicator || record.indicator_key}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {record.indicator_key}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-600">
                        {record.state || "—"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-600">
                        {record.year || "—"}
                      </td>

                      <td className="px-4 py-4 text-sm font-semibold text-gray-700">
                        {record.value ?? "—"} {record.unit || ""}
                      </td>

                      <td className="px-4 py-4 text-sm capitalize text-gray-600">
                        {record.sector || "—"}
                      </td>

                      <td className="break-all px-4 py-4 text-xs text-gray-500">
                        {record.dataset_id || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="mt-5 text-xs leading-5 text-gray-400">
          These checks identify potential data-quality issues, not confirmed errors.
          Percentage values outside 0–100 require further verification.
          Duplicate figure groups are based on state, indicator and year.
        </p>
      </div>



      {/* Conflict monitoring */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
              Source Conflicts
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Review disagreements between published data sources.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
                setLoading(true);
                setError("");
                setRefreshKey((previous) => previous + 1);
            }}
            disabled={loading}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-[#0B3C5D] hover:text-[#0B3C5D] disabled:opacity-50"
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>


        {/* Quality Snapshot */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 mt-3">
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Quality Snapshot
          </h2>

          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">
                Conflict Resolution Rate
              </p>

              <p className="mt-2 text-3xl font-bold text-[#1F7A3F]">
                {loading ? "—" : `${resolutionRate}%`}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                {resolvedCount.toLocaleString("en-NG")} of{" "}
                {totalConflictCount.toLocaleString("en-NG")} conflicts resolved
              </p>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#1F7A3F] transition-all duration-500"
                  style={{
                    width: `${loading ? 0 : resolutionRate}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Conflicts Requiring Attention
              </p>

              <p className="mt-2 text-3xl font-bold text-amber-600">
                {loading ? "—" : needsAttentionCount.toLocaleString("en-NG")}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Unresolved and flagged conflicts
              </p>
            </div>
          </div>
        </div>


        {/* Conflict Filters */}
        <div className="mt-6 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:p-5">
          <h3 className="mb-4 text-sm font-semibold text-[#0B3C5D]">
            Filter Conflicts
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-2 block text-xs font-medium text-gray-600">
                Indicator Key
              </label>
              <input
                type="text"
                value={filterDraft.indicator}
                onChange={(event) =>
                  setFilterDraft((previous) => ({
                    ...previous,
                    indicator: event.target.value,
                  }))
                }
                placeholder="e.g. anc4_pct"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3C5D]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-gray-600">
                State
              </label>
              <input
                type="text"
                value={filterDraft.state}
                onChange={(event) =>
                  setFilterDraft((previous) => ({
                    ...previous,
                    state: event.target.value,
                  }))
                }
                placeholder="e.g. Lagos"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3C5D]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-gray-600">
                Year
              </label>
              <input
                type="number"
                value={filterDraft.year}
                onChange={(event) =>
                  setFilterDraft((previous) => ({
                    ...previous,
                    year: event.target.value,
                  }))
                }
                placeholder="e.g. 2024"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3C5D]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-gray-600">
                Dataset ID
              </label>
              <input
                type="text"
                value={filterDraft.dataset_id}
                onChange={(event) =>
                  setFilterDraft((previous) => ({
                    ...previous,
                    dataset_id: event.target.value,
                  }))
                }
                placeholder="Enter dataset UUID"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3C5D]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                const emptyFilters = {
                  indicator: "",
                  state: "",
                  year: "",
                  dataset_id: "",
                };

                setFilterDraft(emptyFilters);
                setAppliedFilters(emptyFilters);
                setLoading(true);
                setOffset(0);
                setError("");
              }}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Clear Filters
            </button>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError("");
                setOffset(0);
                setAppliedFilters({
                  indicator: filterDraft.indicator.trim(),
                  state: filterDraft.state.trim(),
                  year: filterDraft.year.trim(),
                  dataset_id: filterDraft.dataset_id.trim(),
                });
              }}
              className="rounded-lg bg-[#0B3C5D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#082F49]"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Status tabs */}
        <div className="mt-6 flex flex-wrap gap-3 border-b border-gray-200">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                if (activeStatus === tab.value) return;

                setLoading(true);
                setError("");
                setActiveStatus(tab.value);
                setOffset(0);
                }}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeStatus === tab.value
                  ? "border-[#0B3C5D] text-[#0B3C5D]"
                  : "border-transparent text-gray-500 hover:text-[#0B3C5D]"
              }`}
            >
              {tab.label}
              <span className="ml-2 rounded-full bg-gray-100 px-2 py-1 text-xs">
                {Number(counts[tab.value] || 0)}
              </span>
            </button>
          ))}
        </div>

        {/* Loading and errors */}
        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Loading source conflicts...
          </p>
        ) : error ? (
          <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        ) : conflicts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium text-gray-700">
              No {activeStatus} conflicts
            </p>

            <p className="mt-2 text-sm text-gray-500">
              There are currently no conflicts in this category.
            </p>
          </div>
        ) : (
          <>
            
            {/* Conflict table */}
            <div className="mb-4 flex justify-start sm:justify-end">
              <div className="flex w-full items-center gap-3 sm:w-auto mt-3">
                <label
                  htmlFor="conflictSort"
                  className="text-sm font-medium text-gray-600 "
                >
                  Sort by:
                </label>

                <select
                  id="conflictSort"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#0B3C5D]"
                >
                  <option value="year-desc">Year (Newest first)</option>
                  <option value="year-asc">Year (Oldest first)</option>
                  <option value="indicator">Indicator (A–Z)</option>
                  <option value="state">State (A–Z)</option>
                  <option value="sources-desc">Most sources</option>
                </select>
              </div>
            </div>

            <div className="mt-5 max-w-full overflow-x-auto overscroll-x-contain">
              <table className="w-full min-w-225 text-left">
                <thead className="bg-gray-50">
                <tr>
                    {["Indicator", "State", "Year", "Sources", "Reported Values", "Status", "Actions"].map(
                    (heading) => (
                        <th
                        key={heading}
                        className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                        {heading}
                        </th>
                    )
                    )}
                </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {sortedConflicts.map((conflict) => (
                    <tr
                      key={`${conflict.indicator_key}-${conflict.state}-${conflict.year}`}
                      className="hover:bg-gray-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-gray-800">
                          {conflict.indicator_name || conflict.indicator_key}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {conflict.indicator_key}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {conflict.state}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {conflict.year}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {Array.isArray(conflict.sources)
                          ? conflict.sources.length
                          : 0}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {conflict.sources?.map((source) => (
                            <span
                              key={source.dataset_id}
                              className="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700"
                            >
                              {source.value === null || source.value === undefined
                                ? "—"
                                : Number.isFinite(Number(source.value))
                                  ? Number(source.value).toLocaleString("en-NG")
                                  : source.value}
                              {" "}
                              {conflict.unit || ""}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize text-gray-700">
                          {conflict.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <button
                            type="button"
                            onClick={() => {
                            setSelectedConflict(conflict);
                            setActionType(null);
                            setActionNote("");
                            setSelectedDatasetId("");
                            setActionError("");
                            setActionSuccess("");
                            }}
                            className="rounded-lg border border-[#0B3C5D] px-3 py-2 text-xs font-semibold text-[#0B3C5D] transition hover:bg-[#0B3C5D] hover:text-white"
                        >
                            Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
              <p className="text-sm text-gray-500">
                Showing {offset + 1}–{offset + conflicts.length} of {total}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setError("");
                    setOffset((previous) =>
                        Math.max(0, previous - PAGE_SIZE)
                    );
                    }}
                  disabled={offset === 0 || loading}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setError("");
                    setOffset((previous) => previous + PAGE_SIZE);
                    }}
                  disabled={offset + conflicts.length >= total || loading}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

        {selectedConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6">

            <div className="flex items-start justify-between gap-4">
                <div>
                <h2 className="text-xl font-bold text-[#0B3C5D]">
                    Conflict Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Compare the values reported by contributing sources.
                </p>
                </div>

                <button
                type="button"
                onClick={() => setSelectedConflict(null)}
                className="rounded-lg px-3 py-1 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                ×
                </button>
            </div>

            {/* Conflict information */}
            <div className="mt-6 grid gap-5 rounded-xl bg-gray-50 p-5 sm:grid-cols-3">
                <div>
                <p className="text-xs text-gray-500">Indicator</p>
                <p className="mt-1 text-sm font-semibold text-gray-800">
                    {selectedConflict.indicator_name || selectedConflict.indicator_key}
                </p>
                <p className="text-xs text-gray-500">
                    {selectedConflict.indicator_key}
                </p>
                </div>

                <div>
                <p className="text-xs text-gray-500">State</p>
                <p className="mt-1 text-sm font-semibold text-gray-800">
                    {selectedConflict.state}
                </p>
                </div>

                <div>
                <p className="text-xs text-gray-500">Year</p>
                <p className="mt-1 text-sm font-semibold text-gray-800">
                    {selectedConflict.year}
                </p>
                </div>
            </div>

            {/* Source comparison */}
            <div className="mt-7">
                <h3 className="mb-4 text-lg font-semibold text-[#0B3C5D]">
                Contributing Sources
                </h3>

                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                <table className="w-full min-w-275 table-fixed text-left">

                    <colgroup>
                      <col className="w-[25%]" />
                      <col className="w-[20%]" />
                      <col className="w-[10%]" />
                      <col className="w-[8%]" />
                      <col className="w-[17%]" />
                      <col className="w-[10%]" />
                      <col className="w-[10%]" />
                    </colgroup>
                    <thead className="bg-gray-50">
                    <tr>
                        {[
                          "Dataset",
                          "Publisher",
                          "Value",
                          "Version",
                          "Source Role",
                          "Last Verified",
                          "Availability",
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-4 py-3 text-xs font-semibold uppercase text-gray-500"
                          >
                            {heading}
                          </th>
                        ))}
                    </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                    {selectedConflict.sources?.map((source) => (
                        <tr key={source.dataset_id}>
                        <td className="px-4 py-4">
                            <p className="text-sm font-semibold text-gray-800">
                            {source.title || source.dataset_name || "Untitled dataset"}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                            {source.source_label || source.source_type || "—"}
                            </p>
                        </td>

                        <td className="wrap-break-word px-4 py-4 text-sm text-gray-600 ">
                        {source.publisher || "—"}
                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                            {source.value ?? "—"} {selectedConflict.unit || ""}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-600">
                            {source.version ?? "—"}
                        </td>

                        <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-1">
                            {source.is_default && (
                                <span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">
                                Default
                                </span>
                            )}

                            {source.is_primary && (
                                <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                                Primary
                                </span>
                            )}

                            {source.dataset_id === selectedConflict.serving_dataset_id && (
                                <span className="rounded-full bg-purple-50 px-2 py-1 text-xs text-purple-700">
                                Serving
                                </span>
                            )}

                            {!source.is_default &&
                                !source.is_primary &&
                                source.dataset_id !== selectedConflict.serving_dataset_id && (
                                <span className="text-xs text-gray-400">
                                    Other
                                </span>
                                )}
                            </div>

                            {source.is_default && source.default_reason && (
                              <p className="mt-2 max-w-55 whitespace-normal wrap-break-word text-xs leading-5 text-gray-500">
                                {source.default_reason}
                              </p>
                            )}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-600">
  <div className="space-y-3">
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        Last Verified
      </p>
      <p className="mt-1">
        {source.last_verified
          ? new Date(`${source.last_verified}T00:00:00`).toLocaleDateString(
              "en-NG",
              {
                day: "numeric",
                month: "short",
                year: "numeric",
              }
            )
          : "—"}
      </p>
    </div>

    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        Approved On
      </p>
      <p className="mt-1">
        {source.approved_on
          ? new Date(source.approved_on).toLocaleDateString("en-NG", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "—"}
      </p>
    </div>
  </div>
</td>

                        <td className="px-4 py-4">
                          {source.is_live === true ? (
                            <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-700">
                              Live
                            </span>
                          ) : source.is_live === false ? (
                            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
                              Not live
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">Unknown</span>
                          )}
                        </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
            </div>

            {/* Previous decision */}
            <div className="mt-7 rounded-xl border border-gray-100 p-4 sm:p-5">
                <h3 className="font-semibold text-[#0B3C5D]">
                Previous Review Information
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                    <p className="text-xs text-gray-500">Decision By</p>
                    <p className="mt-1 text-sm text-gray-800">
                    {selectedConflict.decided_by || "No decision recorded"}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-gray-500">Decision Date</p>
                    <p className="mt-1 text-sm text-gray-800">
                    {selectedConflict.decided_at
                        ? new Date(selectedConflict.decided_at).toLocaleString("en-NG")
                        : "—"}
                    </p>
                </div>
                </div>

                <div className="mt-4">
                <p className="text-xs text-gray-500">Review Note</p>
                <p className="mt-1 text-sm leading-6 text-gray-700">
                    {selectedConflict.note || "No review note recorded."}
                </p>
                </div>
            </div>


            {/* Conflict Actions */}
            <div className="mt-7 rounded-xl border border-gray-100 p-4 sm:p-5">
              <h3 className="font-semibold text-[#0B3C5D]">
                Conflict Actions
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Choose how this conflict should be handled.
              </p>

              {actionSuccess && (
                <p className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                  {actionSuccess}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {!selectedConflict.flagged &&
                  selectedConflict.status !== "flagged" &&
                  selectedConflict.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionType("flag");
                        setActionNote("");
                        setActionError("");
                      }}
                      className="rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                    >
                      Flag for Review
                    </button>
                  )}

                {selectedConflict.status !== "resolved" && (
                  <button
                    type="button"
                    onClick={() => {
                      setActionType("resolve");
                      setActionNote("");

                      setSelectedDatasetId(
                        selectedConflict.default_dataset_id ||
                        selectedConflict.sources?.find(
                          (source) => source.is_default
                        )?.dataset_id ||
                        ""
                      );

                      setActionError("");
                    }}
                    className="rounded-lg bg-[#1F7A3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#176332]"
                  >
                    Resolve Conflict
                  </button>
                )}

                {(selectedConflict.status === "resolved" ||
                  selectedConflict.status === "flagged" ||
                  selectedConflict.flagged) && (
                    <button
                      type="button"
                      onClick={handleReopenConflict}
                      disabled={actionLoading}
                      className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {actionLoading ? "Processing..." : "Reopen Conflict"}
                    </button>
                  )}
              </div>

              {/* Flag form */}
              {actionType === "flag" && (
                <div className="mt-5 rounded-lg bg-amber-50 p-4">
                  <h4 className="font-semibold text-amber-800">
                    Flag this conflict
                  </h4>

                  <p className="mt-1 text-sm text-amber-700">
                    Explain why this conflict requires further review.
                  </p>

                  <textarea
                    value={actionNote}
                    onChange={(event) => setActionNote(event.target.value)}
                    rows={4}
                    placeholder="Enter the reason for flagging..."
                    className="mt-3 w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-amber-400"
                  />

                  <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setActionType(null);
                        setActionNote("");
                        setActionError("");
                      }}
                      disabled={actionLoading}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleFlagConflict}
                      disabled={actionLoading || !actionNote.trim()}
                      className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLoading ? "Flagging..." : "Confirm Flag"}
                    </button>
                  </div>
                </div>
              )}

              {/* Resolve form */}
              {actionType === "resolve" && (
                <div className="mt-5 rounded-lg bg-green-50 p-4">
                  <h4 className="font-semibold text-green-800">
                    Resolve this conflict
                  </h4>

                  <p className="mt-1 text-sm text-green-700">
                    Select the dataset that should become the primary source.
                  </p>

                  <label className="mt-4 block text-sm font-medium text-gray-700">
                    Preferred source dataset
                  </label>

                  <select
                    value={selectedDatasetId}
                    onChange={(event) => {
                      setSelectedDatasetId(event.target.value);
                      setActionError("");
                    }}
                    className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#1F7A3F]"
                  >
                    <option value="">Select a dataset</option>

                    {selectedConflict.sources?.map((source) => (
                      <option
                        key={source.dataset_id}
                        value={source.dataset_id}
                      >
                        {source.title || source.dataset_name || "Untitled dataset"}
                        {source.is_default ? " (Default source)" : ""}
                      </option>
                    ))}
                  </select>

                  {selectedConflict.sources?.find(
                    (source) => source.dataset_id === selectedDatasetId
                  )?.is_default === false && (
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700">
                        Reason for overriding the default source *
                      </label>

                      <textarea
                        value={actionNote}
                        onChange={(event) => setActionNote(event.target.value)}
                        rows={4}
                        placeholder="Explain why this dataset should be preferred..."
                        className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#1F7A3F]"
                      />
                    </div>
                  )}

                  <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setActionType(null);
                        setActionNote("");
                        setSelectedDatasetId("");
                        setActionError("");
                      }}
                      disabled={actionLoading}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleResolveConflict}
                      disabled={actionLoading || !selectedDatasetId}
                      className="rounded-lg bg-[#1F7A3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLoading ? "Resolving..." : "Confirm Resolution"}
                    </button>
                  </div>
                </div>
              )}

              {actionError && (
                <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                  {actionError}
                </p>
              )}
            </div>


            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedConflict(null)}
                className="rounded-lg bg-[#0B3C5D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#082F49] w-full sm:w-auto"
              >
                Close
              </button>
            </div>

          </div>
        </div>
        )}

    </div>
  );
}

export default SuperAdminQualityAssurance;
