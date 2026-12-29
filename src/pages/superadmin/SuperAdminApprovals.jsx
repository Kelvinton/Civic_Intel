
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";
function SuperAdminApprovals() {
    const [activeTab, setActiveTab] = useState("datasets");

    const [datasets, setDatasets] = useState([]);
    const [totalPendingDatasets, setTotalPendingDatasets] = useState(0);

    const [currentPage, setCurrentPage] = useState(1);
    const datasetsPerPage = 20;

    const [indicators, setIndicators] = useState([]);
    const [totalPendingIndicators, setTotalPendingIndicators] = useState(0);
    const [indicatorLoading, setIndicatorLoading] = useState(false);
    const [indicatorError, setIndicatorError] = useState("");
    const [selectedIndicators, setSelectedIndicators] = useState([]);
    const [indicatorSuccess, setIndicatorSuccess] = useState("");
    const [approvalError, setApprovalError] = useState("");
    const [editingIndicator, setEditingIndicator] = useState(null);
    const [editLoading, setEditLoading] = useState(false);
    const [editError, setEditError] = useState("");

    const [availableIndicators, setAvailableIndicators] = useState([]);
    const [mergingIndicator, setMergingIndicator] = useState(null);
    const [mergeTarget, setMergeTarget] = useState("");
    const [mergeLoading, setMergeLoading] = useState(false);
    const [mergeError, setMergeError] = useState("");
    const [availableIndicatorsLoading, setAvailableIndicatorsLoading] = useState(false);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [selectedDataset, setSelectedDataset] = useState(null);

    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");
    const [datasetSuccess, setDatasetSuccess] = useState("");

    useEffect(() => {
        if (!datasetSuccess) return;

        const timeoutId = setTimeout(() => {
            setDatasetSuccess("");
        }, 1500);

        return () => clearTimeout(timeoutId);
    }, [datasetSuccess]);

    useEffect(() => {
        if (!indicatorSuccess) return;

        const timeoutId = setTimeout(() => {
            setIndicatorSuccess("");
        }, 1500);

        return () => clearTimeout(timeoutId);
    }, [indicatorSuccess]);

    const [acknowledgeConflicts, setAcknowledgeConflicts] = useState(false);

    const [showRejectForm, setShowRejectForm] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");

    useEffect(() => {
        if (!selectedDataset) return;

        const previousBodyOverflow = document.body.style.overflow;
        const previousHtmlOverflow = document.documentElement.style.overflow;

        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousHtmlOverflow;
        };
    }, [selectedDataset]);

    const loadDatasets = useCallback(
        async (isRefresh = false) => {
            try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await apiRequest(
            `/datasets?status=pending_review&limit=${datasetsPerPage}&offset=${(currentPage - 1) * datasetsPerPage}`
            );

            const items = Array.isArray(response?.items) ? response.items : [];

            setDatasets(items);
            setTotalPendingDatasets(response?.total ?? items.length);

            const total = response?.total ?? items.length;
            const totalPages = Math.max(1, Math.ceil(total / datasetsPerPage));

            if (currentPage > totalPages) {
                setCurrentPage(totalPages);
            }
            } catch (err) {
            setError(
                err.message || "Unable to load pending datasets."
            );
            } finally {
            if (isRefresh) {
                setRefreshing(false);
            } else {
                setLoading(false);
            }
            }

        }, [currentPage, datasetsPerPage]
    );


    const handleApproveDataset = async () => {
        if (!selectedDataset) return;

        if (
            selectedDataset.conflict_count > 0 &&
            !acknowledgeConflicts
        ) {
            setActionError(
                "Please acknowledge the dataset conflicts before approving."
            );
            return;
        }

        try {
            setActionLoading(true);
            setActionError("");
            setDatasetSuccess("");

            await apiRequest(
                `/datasets/${selectedDataset.id}/approve`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        acknowledge_conflicts: acknowledgeConflicts,
                    }),
                }
            );

            setSelectedDataset(null);
            setAcknowledgeConflicts(false);

            setDatasetSuccess(
                `"${selectedDataset.title}" approved successfully.`
            );

            await loadDatasets(true);
        } catch (err) {
            setActionError(
                err.message || "Unable to approve this dataset."
            );
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectDataset = async () => {
        if (!selectedDataset) return;

        if (!rejectionReason.trim()) {
            setActionError("Please provide a reason for rejecting this dataset.");
            return;
        }

        try {
            setActionLoading(true);
            setActionError("");
            setDatasetSuccess("");

            await apiRequest(
                `/datasets/${selectedDataset.id}/reject`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        reason: rejectionReason.trim(),
                    }),
                }
            );

            setSelectedDataset(null);
            setShowRejectForm(false);
            setRejectionReason("");
            setAcknowledgeConflicts(false);

            setDatasetSuccess(
                `"${selectedDataset.title}" rejected successfully.`
            );

            await loadDatasets(true);
        } catch (err) {
            setActionError(
                err.message || "Unable to reject this dataset."
            );
        } finally {
            setActionLoading(false);
        }
    };

    const loadIndicators = useCallback(async () => {
        try {
            setIndicatorLoading(true);
            setIndicatorError("");

            const response = await apiRequest("/indicator-review");

            const nextIndicators = Array.isArray(response)
            ? response
            : response.items || [];

            setIndicators(nextIndicators);
            setTotalPendingIndicators(
                Array.isArray(response) ? nextIndicators.length : response.total ?? nextIndicators.length
            );

            setSelectedIndicators((previous) =>
                previous.filter((key) =>
                    nextIndicators.some((indicator) => indicator.key === key)
                )
            );
        } catch (err) {
            setIndicatorError(
                err.message || "Unable to load pending indicators."
            );
        } finally {
            setIndicatorLoading(false);
        }
    }, []);

    const loadAvailableIndicators = useCallback(async () => {
        try {
            setAvailableIndicatorsLoading(true);
            setMergeError("");

            const response = await apiRequest("/indicators");

            setAvailableIndicators(Array.isArray(response) ? response : []);
        } catch (err) {
            setMergeError(
            err.message || "Unable to load registered indicators."
            );
        } finally {
            setAvailableIndicatorsLoading(false);
        }
    }, []);

    const handleSaveIndicator = async () => {
        if (!editingIndicator) return;

        try {
            setEditLoading(true);
            setEditError("");
            setIndicatorSuccess("");

            const originalKey = editingIndicator.originalKey;

            const updatedIndicator = await apiRequest(
                `/indicator-review/${encodeURIComponent(originalKey)}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        key: editingIndicator.key,
                        name: editingIndicator.name,
                        sector: editingIndicator.sector,
                        category: editingIndicator.category,
                        unit: editingIndicator.unit,
                        higher_is_better: editingIndicator.higher_is_better,
                    }),
                }
            );

            setIndicators((previous) =>
                previous.map((indicator) =>
                    indicator.key === originalKey
                        ? updatedIndicator
                        : indicator
                )
            );

            setEditingIndicator(null);
            setIndicatorSuccess("Indicator updated successfully.");
        } catch (err) {
            setEditError(
                err.message || "Unable to update this indicator."
            );

        } finally {
            setEditLoading(false);
        }
    };

    const handleApproveIndicators = async () => {
        if (selectedIndicators.length === 0) return;

        const confirmed = window.confirm(
            `Approve ${selectedIndicators.length} selected indicator(s)?`
        );

        if (!confirmed) return;

        try {
            setEditLoading(true);
            setEditError("");
            setIndicatorSuccess("");
            setApprovalError("");

            const result = await apiRequest("/indicator-review/approve", {
                method: "POST",
                body: JSON.stringify({
                    keys: selectedIndicators,
                }),
            });

            const approvedCount = result.approved?.length || 0;
            const alreadyActiveCount = result.already_active?.length || 0;

            setSelectedIndicators([]);

            setIndicatorSuccess(
                `${approvedCount} indicator(s) approved successfully. ${
                    alreadyActiveCount > 0
                        ? `${alreadyActiveCount} indicator(s) were already active.`
                        : ""
                }`
            );

            await loadIndicators();
        } catch (err) {
            setApprovalError(
                err.message || "Unable to approve selected indicators."
            );

        } finally {
            setEditLoading(false);
        }
    };

    const handleMergeIndicator = async () => {
        if (!mergingIndicator || !mergeTarget) return;

        const target = availableIndicators.find(
            (indicator) => indicator.key === mergeTarget
        );

        if (!target) {
            setMergeError("Please select a valid destination indicator.");
            return;
        }

        const confirmed = window.confirm(
            `Merge "${mergingIndicator.name}" into "${target.name}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setMergeLoading(true);
            setMergeError("");
            setIndicatorSuccess("");

            const result = await apiRequest(
                `/indicator-review/${encodeURIComponent(mergingIndicator.key)}/merge`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        into: mergeTarget,
                    }),
                }
            );

            setSelectedIndicators((previous) =>
                previous.filter((key) => key !== mergingIndicator.key)
            );

            setIndicatorSuccess(
                `"${mergingIndicator.name}" merged successfully into "${target.name}". ${result.values_moved ?? 0} value(s) moved.`
            );

            setMergingIndicator(null);
            setMergeTarget("");

            await loadIndicators();
        } catch (err) {
            setMergeError(
                err.message || "Unable to merge this indicator."
            );
        } finally {
            setMergeLoading(false);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadDatasets();
        }, 0);

        return () => clearTimeout(timeoutId);
    }, [loadDatasets]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadIndicators();
        }, 0);

        return () => clearTimeout(timeoutId);
    }, [loadIndicators]);



  return (

    <div className="space-y-6">
        {/* Page Header */}
        <div>
            <h1 className="text-2xl font-bold text-[#0B3C5D]">
            Approval Centre
            </h1>
            <p className="mt-1 text-sm text-gray-500">
            Review and manage dataset submissions and proposed indicators.
            </p>
        </div>

        {/* Approval Status Summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">

            {/* Pending Datasets */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-sm font-medium text-gray-500">
                    Pending Datasets
                </p>

                <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                    {loading || error ? "—" : totalPendingDatasets}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                    Awaiting review
                </p>
            </div>

            {/* Pending Indicators */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-sm font-medium text-gray-500">
                    Pending Indicators
                </p>

                <p className="mt-2 text-3xl font-bold text-amber-600">
                    {indicatorLoading || indicatorError ? "—" : totalPendingIndicators}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                    Awaiting approval or review
                </p>
            </div>

            {/* Total Pending Reviews */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-sm font-medium text-gray-500">
                    Total Pending Reviews
                </p>

                <p className="mt-2 text-3xl font-bold text-[#1F7A3F]">
                    {loading || error || indicatorLoading || indicatorError
                    ? "—"
                    : totalPendingDatasets + totalPendingIndicators}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                    Datasets and indicators awaiting review
                </p>
            </div>

        </div>

        {/* Approval Tabs */}
        <div className="flex max-w-full gap-3 overflow-x-auto whitespace-nowrap border-b border-gray-200">
        <button
            type="button"
            onClick={() => setActiveTab("datasets")}
            className={`border-b-2 shrink-0 px-4 py-3 text-sm font-semibold ${
            activeTab === "datasets"
                ? "border-[#0B3C5D] text-[#0B3C5D]"
                : "border-transparent text-gray-500 hover:text-[#0B3C5D]"
            }`}
        >
            Dataset Approvals
        </button>

        <button
            type="button"
            onClick={() => {
                setActiveTab("indicators");
                loadIndicators();
            }}
            className={`border-b-2 shrink-0 px-4 py-3 text-sm font-semibold ${
            activeTab === "indicators"
                ? "border-[#0B3C5D] text-[#0B3C5D]"
                : "border-transparent text-gray-500 hover:text-[#0B3C5D]"
            }`}
        >
            Indicator Reviews
        </button>
        </div>


        {/* Tab Content */}
        {activeTab === "datasets" ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                    Pending Dataset Submissions
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                    Review dataset submissions awaiting approval.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => loadDatasets(true)}
                    disabled={loading || refreshing}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-[#0B3C5D] hover:text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {refreshing ? "Refreshing..." : "↻ Refresh"}
                </button>
            </div>

            {datasetSuccess && (
                <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {datasetSuccess}
                </div>
            )}

            {loading ? (
            <p className="mt-6 text-sm text-gray-500">
                Loading pending datasets...
            </p>
            ) : error ? (
            <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
            </p>
            ) : datasets.length === 0 ? (
            <div className="py-12 text-center">
                <p className="font-medium text-gray-700">
                No pending datasets
                </p>

                <p className="mt-2 text-sm text-gray-500">
                There are currently no dataset submissions awaiting review.
                </p>
            </div>
            ) : (
            <div className="mt-6">
                <p className="mb-4 text-sm text-gray-600">
                    {totalPendingDatasets.toLocaleString("en-NG")} pending dataset submission(s) found.
                </p>

                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                    <table className="w-full min-w-300 table-fixed text-left">
                    <thead className="bg-gray-50">
                        <tr>
                        {[
                            "Dataset",
                            "Publisher",
                            "Submitted By",
                            "Geography",
                            "Records",
                            "Conflicts",
                            "Date Submitted",
                            "Actions",
                        ].map((heading) => (
                            <th
                                key={heading}
                                className={`px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 ${
                                    heading === "Dataset" ? "w-[28%]" : ""
                                }`}
                            >
                            {heading}
                            </th>
                        ))}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {datasets.map((dataset) => (
                        <tr key={dataset.id} className="hover:bg-gray-50/70">
                            <td className="px-6 py-5">
                                <p className="whitespace-normal wrap-break-word text-sm font-semibold leading-6 text-gray-800">
                                    {dataset.title}
                                </p>
                                <p className="mt-1 whitespace-normal wrap-break-word text-xs leading-5 text-gray-500">
                                    {dataset.dataset_name}
                                </p>
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                            {dataset.publisher || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                            {dataset.submitted_by || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                            {dataset.geography || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                            {Number(dataset.value_count || 0).toLocaleString("en-NG")}
                            </td>

                            <td className="px-5 py-4">
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                dataset.conflict_count > 0
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-green-50 text-green-700"
                                }`}
                            >
                                {dataset.conflict_count || 0}
                            </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-500">
                            {dataset.created_at
                                ? new Date(dataset.created_at).toLocaleDateString("en-NG", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                })
                                : "—"}
                            </td>

                            <td className="whitespace-nowrap px-5 py-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedDataset(dataset);
                                    setAcknowledgeConflicts(false);
                                    setShowRejectForm(false);
                                    setRejectionReason("");
                                    setActionError("");
                                }}
                                className="rounded-lg bg-[#0B3C5D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#082F49]"
                            >
                                Review
                            </button>
                            </td>
                        </tr>
                        ))}
                    </tbody>
                    </table>

                </div>

                {/* Dataset Pagination */}
                <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-500">
                        Showing page {currentPage} of{" "}
                        {Math.max(1, Math.ceil(totalPendingDatasets / datasetsPerPage))}
                    </p>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((previous) => previous - 1)}
                            disabled={currentPage === 1 || loading}
                            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:border-[#0B3C5D] hover:text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <button
                            type="button"
                            onClick={() => setCurrentPage((previous) => previous + 1)}
                            disabled={
                                currentPage >= Math.ceil(totalPendingDatasets / datasetsPerPage) ||
                                loading
                            }
                            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:border-[#0B3C5D] hover:text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
                </div>
            )}
        </div>
        ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                        Pending Indicator Reviews
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Review proposed indicators before making them available publicly.
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">

                    <button
                        type="button"
                        onClick={loadIndicators}
                        disabled={indicatorLoading}
                        className="w-full rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-[#0B3C5D] hover:text-[#0B3C5D] disabled:opacity-50 sm:w-auto"
                    >
                        {indicatorLoading ? "Refreshing..." : "↻ Refresh"}
                    </button>
                    <button
                    type="button"
                    onClick={handleApproveIndicators}
                    disabled={
                        selectedIndicators.length === 0 || editLoading
                    }
                    className="w-full rounded-lg bg-[#1F7A3F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#176331] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                    {editLoading
                        ? "Processing..."
                        : `Approve Selected (${selectedIndicators.length})`}
                    </button>
                </div>
            </div>

            {indicatorSuccess && (
                <div className="mt-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {indicatorSuccess}
                </div>
            )}

            {approvalError && (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {approvalError}
                </div>
            )}

            {indicatorLoading ? (
                <p className="mt-6 text-sm text-gray-500">
                    Loading pending indicators...
                </p>
            ) : indicatorError ? (
                <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                    {indicatorError}
                </p>
            ) : indicators.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                        <span className="text-2xl text-gray-400">✓</span>
                    </div>

                    <p className="font-semibold text-gray-700">
                        No pending indicators
                    </p>

                    <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
                        There are currently no proposed indicators awaiting review.
                        Newly submitted indicators will appear here when they are ready
                        for approval.
                    </p>
                </div>
            ) : (
                <div className="mt-6">
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                        <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-[#0B3C5D]">
                            Pending: {totalPendingIndicators}
                        </span>

                        <span className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
                            Selected: {selectedIndicators.length}
                        </span>
                    </div>

                    <div className="max-w-full overflow-x-auto overscroll-x-contain">
                        <table className="w-full min-w-300 table-fixed text-left">
                            <thead className="bg-gray-50">
                                <tr>
                                    {[
                                        "Select",
                                        "Indicator",
                                        "Key",
                                        "Sector",
                                        "Category",
                                        "Unit",
                                        "Values",
                                        "Proposed By",
                                        "Higher Is Better",
                                        "Actions",
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500"
                                        >
                                            {heading === "Select" ? (
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        indicators.length > 0 &&
                                                        indicators.every((indicator) =>
                                                            selectedIndicators.includes(indicator.key)
                                                        )
                                                    }
                                                    onChange={(e) => {
                                                        setSelectedIndicators(
                                                            e.target.checked
                                                                ? indicators.map((indicator) => indicator.key)
                                                                : []
                                                        );
                                                    }}
                                                    className="h-4 w-4 accent-[#0B3C5D]"
                                                    aria-label="Select all indicators"
                                                />
                                            ) : (
                                                heading
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {indicators.map((indicator) => (
                                    <tr
                                        key={indicator.key}
                                        className="hover:bg-gray-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedIndicators.includes(indicator.key)}
                                                onChange={(e) => {
                                                    setSelectedIndicators((previous) =>
                                                        e.target.checked
                                                            ? [...previous, indicator.key]
                                                            : previous.filter(
                                                                (key) => key !== indicator.key
                                                            )
                                                    );
                                                }}
                                                className="h-4 w-4 accent-[#0B3C5D]"
                                            />
                                        </td>

                                        <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                                            {indicator.name}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.key}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.sector}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.category}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.unit}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {Number(indicator.value_count || 0).toLocaleString("en-NG")}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.proposed_by || "—"}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {indicator.higher_is_better ? "Yes" : "No"}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            {/* Edit Button */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMergingIndicator(null);
                                                    setMergeTarget("");
                                                    setMergeError("");

                                                    setEditingIndicator({
                                                        ...indicator,
                                                        originalKey: indicator.key,
                                                    });
                                                }}
                                                className="rounded-lg border border-[#0B3C5D] px-3 py-2 text-xs font-semibold text-[#0B3C5D] transition hover:bg-[#0B3C5D] hover:text-white"
                                            >
                                                Edit
                                            </button>

                                            {/* Merge Button */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingIndicator(null);
                                                    setEditError("");

                                                    setMergingIndicator(indicator);
                                                    setMergeTarget("");
                                                    setMergeError("");

                                                    loadAvailableIndicators();
                                                }}
                                                className="ml-2 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50"
                                            >
                                                Merge
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
        )}

        {editingIndicator && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/40 px-4 py-6">
                <div
                    className="h-fit w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6"
                    style={{ maxHeight: "90vh" }}
                >
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold text-[#0B3C5D]">
                                Edit Indicator
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Correct the proposed indicator details before approval.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setEditingIndicator(null)}
                            disabled={editLoading}
                            className="rounded-lg px-3 py-1 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        >
                            ×
                        </button>
                    </div>

                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                        {[
                            ["key", "Indicator Key"],
                            ["name", "Indicator Name"],
                            ["sector", "Sector"],
                            ["category", "Category"],
                            ["unit", "Unit"],
                        ].map(([field, label]) => (
                            <div key={field}>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {label}
                                </label>

                                <input
                                    type="text"
                                    value={editingIndicator[field] || ""}
                                    onChange={(e) =>
                                        setEditingIndicator((previous) => ({
                                            ...previous,
                                            [field]: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#0B3C5D] focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        ))}
                    </div>

                    <label className="mt-5 flex items-center gap-3 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            checked={Boolean(editingIndicator.higher_is_better)}
                            onChange={(e) =>
                                setEditingIndicator((previous) => ({
                                    ...previous,
                                    higher_is_better: e.target.checked,
                                }))
                            }
                            className="h-4 w-4 accent-[#0B3C5D]"
                        />

                        Higher values indicate better performance
                    </label>

                    {editError && (
                        <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                            {editError}
                        </p>
                    )}

                    <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={() => {
                                setEditingIndicator(null);
                                setEditError("");
                            }}
                            disabled={editLoading}
                            className="w-full rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={handleSaveIndicator}
                            disabled={
                                editLoading ||
                                !editingIndicator.key.trim() ||
                                !editingIndicator.name.trim()
                            }
                            className="w-full rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#082F49] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {editLoading ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {mergingIndicator && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
                <div className="mb-5">
                    <h2 className="text-xl font-semibold text-[#0B3C5D]">
                    Merge Indicator
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                    Merge this proposed indicator into an existing registered
                    indicator. Its associated values will be moved to the
                    destination indicator.
                    </p>
                </div>

                <div className="mb-5 rounded-xl bg-gray-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Indicator to merge
                    </p>

                    <p className="mt-1 font-semibold text-gray-800">
                    {mergingIndicator.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                    Key: {mergingIndicator.key}
                    </p>
                </div>

                <div className="mb-5">
                    <label
                    htmlFor="mergeTarget"
                    className="mb-2 block text-sm font-medium text-gray-700"
                    >
                    Merge into existing indicator
                    </label>

                    {availableIndicatorsLoading ? (
                    <p className="text-sm text-gray-500">
                        Loading registered indicators...
                    </p>
                    ) : availableIndicators.some(
                        (indicator) => indicator.key !== mergingIndicator.key
                    ) ? (
                    <select
                        id="mergeTarget"
                        value={mergeTarget}
                        onChange={(event) => setMergeTarget(event.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F7A3F] focus:ring-2 focus:ring-[#1F7A3F]/20"
                    >
                        <option value="">Select a destination indicator</option>

                        {availableIndicators
                        .filter(
                            (indicator) => indicator.key !== mergingIndicator.key
                        )
                        .map((indicator) => (
                            <option key={indicator.key} value={indicator.key}>
                            {indicator.name} ({indicator.key})
                            </option>
                        ))}
                    </select>
                    ) : (
                    <p className="text-sm text-gray-500">
                        No other registered indicators available to merge into.
                    </p>
                    )}
                </div>

                {mergeError && (
                    <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {mergeError}
                    </p>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                    type="button"
                    onClick={() => {
                        setMergingIndicator(null);
                        setMergeTarget("");
                        setMergeError("");
                    }}
                    disabled={mergeLoading}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
                    >
                    Cancel
                    </button>

                    <button
                    type="button"
                    onClick={handleMergeIndicator}
                    disabled={
                        !mergeTarget ||
                        mergeLoading ||
                        availableIndicatorsLoading
                    }
                    className="w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                    {mergeLoading ? "Merging..." : "Confirm Merge"}
                    </button>
                </div>
                </div>
            </div>
        )}

        {selectedDataset && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/40 px-4 py-6">
                <div
                className="h-fit w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6"
                style={{
                    maxHeight: "90vh",
                }}
                >
                <div className="flex items-start justify-between gap-4">
                    <div>
                    <h2 className="text-xl font-bold text-[#0B3C5D]">
                        Dataset Review
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Review the submission details before making a decision.
                    </p>
                    </div>

                    <button
                    type="button"
                    onClick={() => {
                        setSelectedDataset(null);
                        setShowRejectForm(false);
                        setRejectionReason("");
                        setAcknowledgeConflicts(false);
                        setActionError("");
                    }}
                    className="rounded-lg px-3 py-1 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    >
                    ×
                    </button>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {[
                    ["Dataset Title", selectedDataset.title],
                    ["Dataset Name", selectedDataset.dataset_name],
                    ["Publisher", selectedDataset.publisher],
                    ["Submitted By", selectedDataset.submitted_by],
                    ["Geography", selectedDataset.geography],
                    ["Vintage", selectedDataset.vintage],
                    ["License", selectedDataset.license],
                    ["Source", selectedDataset.source_label || selectedDataset.source_type],
                    ["File Name", selectedDataset.file_name],
                    ["Version", selectedDataset.version],
                    ["States Covered", selectedDataset.state_count],
                    ["Records", selectedDataset.value_count],
                    [
                        "Years Covered",
                        Array.isArray(selectedDataset.years)
                        ? selectedDataset.years.join(", ")
                        : "—",
                    ],
                    ["Last Verified", selectedDataset.last_verified],
                    ["Conflicts", selectedDataset.conflict_count],
                    ].map(([label, value]) => (
                    <div key={label}>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        {label}
                        </p>

                        <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                        {value ?? "—"}
                        </p>
                    </div>
                    ))}
                </div>

                {selectedDataset.conflict_count > 0 && (
                    <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-800">
                            Conflict Warning
                        </p>

                        <p className="mt-1 text-sm text-amber-700">
                            This dataset contains {selectedDataset.conflict_count} conflict(s).
                            Review them carefully before approval.
                        </p>

                        <label className="mt-4 flex items-start gap-3 text-sm text-amber-800">
                            <input
                                type="checkbox"
                                checked={acknowledgeConflicts}
                                onChange={(e) =>
                                    setAcknowledgeConflicts(e.target.checked)
                                }
                                className="mt-1 h-4 w-4 accent-[#0B3C5D]"
                            />

                            <span>
                                I have reviewed the conflicts and acknowledge them before approving this dataset.
                            </span>
                        </label>
                    </div>
                )}

                <div className="mt-6">
                    {showRejectForm && (
                        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
                            <h3 className="text-sm font-semibold text-red-800">
                                Reject Dataset
                            </h3>

                            <p className="mt-1 text-sm text-red-700">
                                Explain why this dataset is being rejected. The uploader will be able to read this reason.
                            </p>

                            <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                rows={4}
                                placeholder="Enter the reason for rejection..."
                                className="mt-3 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                            />

                            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowRejectForm(false);
                                        setRejectionReason("");
                                        setActionError("");
                                    }}
                                    disabled={actionLoading}
                                    className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 w-full sm:w-auto"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={handleRejectDataset}
                                    disabled={actionLoading || !rejectionReason.trim()}
                                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 w-full sm:w-auto"
                                >
                                    {actionLoading ? "Rejecting..." : "Confirm Rejection"}
                                </button>
                            </div>
                        </div>
                    )}

                    {actionError && (
                        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                            {actionError}
                        </p>
                    )}

                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                        {!showRejectForm && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowRejectForm(true);
                                        setActionError("");
                                    }}
                                    disabled={actionLoading}
                                    className="w-full rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 sm:w-auto"
                                >
                                    Reject
                                </button>

                                <button
                                    type="button"
                                    onClick={handleApproveDataset}
                                    disabled={
                                        actionLoading ||
                                        (selectedDataset.conflict_count > 0 && !acknowledgeConflicts)
                                    }
                                    className="w-full rounded-lg bg-[#1F7A3F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    {actionLoading ? "Processing..." : "Approve Dataset"}
                                </button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                setSelectedDataset(null);
                                setShowRejectForm(false);
                                setRejectionReason("");
                                setAcknowledgeConflicts(false);
                                setActionError("");
                            }}
                            disabled={actionLoading}
                            className="w-full rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
                        >
                            Close
                        </button>
                    </div>
                </div>


                </div>

            </div>
        )}
    </div>


  );
}

export default SuperAdminApprovals;
