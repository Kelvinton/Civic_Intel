
import { useEffect, useState } from "react";
import {
  getAnalyticsConflicts,
  getDatasetConflicts,
  approveDataset,
  rejectDataset,
  updateDataset,
} from "../../api/api.js";

function AdminConflicts() {
  const [datasets, setDatasets] = useState([]);
  const [conflictDetails, setConflictDetails] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [editingDataset, setEditingDataset] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [rejectingDataset, setRejectingDataset] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Fetch the dataset conflict list and individual conflict details.
  async function loadConflicts() {
    setLoading(true);
    setError("");

    try {
      const response = await getAnalyticsConflicts({
        state: "all",
        limit: 100,
        offset: 0,
      });

      const datasetList =
        response?.items || response?.datasets || [];

      setDatasets(datasetList);

      const details = await Promise.all(
        datasetList.map(async (dataset) => {
          const datasetId = dataset.id || dataset.dataset_id;

          try {
            const result = await getDatasetConflicts(datasetId);

            return [datasetId, result];
          } catch (err) {
            return [
              datasetId,
              {
                error:
                  err?.message ||
                  "Unable to load conflict details.",
                conflicts: [],
                notices: [],
              },
            ];
          }
        })
      );

      setConflictDetails(Object.fromEntries(details));
    } catch (err) {
      setError(
        err?.message || "Unable to load dataset conflicts."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleEditDataset(dataset) {
    setEditingDataset(dataset);

    setEditForm({
      title: dataset.title || "",
      publisher: dataset.publisher || "",
      dataset_name: dataset.dataset_name || "",
      vintage: dataset.vintage || "",
      geography: dataset.geography || "",
      license: dataset.license || "",
      last_verified: dataset.last_verified || "",
      source_type: dataset.source_type || "",
    });

    setEditError("");
  }

  async function handleSaveDataset() {
    if (!editingDataset) return;

    const datasetId =
      editingDataset.id || editingDataset.dataset_id;

    setEditLoading(true);
    setEditError("");
    setActionSuccess("");

    try {
      await updateDataset(datasetId, editForm);

      setEditingDataset(null);
      setEditForm({});

      setActionSuccess(
        "Dataset details corrected successfully."
      );

      await loadConflicts();
    } catch (err) {
      setEditError(
        err?.message || "Unable to save dataset corrections."
      );
    } finally {
      setEditLoading(false);
    }
  }

  // Load the page when it first mounts.
  useEffect(() => {
    Promise.resolve().then(() => loadConflicts());
  }, []);

  // Approve a pending dataset.
  async function handleApproveDataset(dataset) {
    const datasetId = dataset.id || dataset.dataset_id;
    const detail = conflictDetails[datasetId];
    const conflicts = detail?.conflicts || [];
    const hasConflicts = conflicts.length > 0;

    const message = hasConflicts
      ? `This dataset has ${conflicts.length} conflict(s).\n\nBy approving, you acknowledge these conflicts and their preserved values.\n\nDo you want to continue?`
      : "Are you sure you want to approve this dataset?";

    if (!window.confirm(message)) return;

    setActionLoading(true);
    setActionError("");
    setActionSuccess("");

    try {
      await approveDataset(datasetId, hasConflicts);

      setActionSuccess("Dataset approved successfully.");

      await loadConflicts();
    } catch (err) {
      setActionError(
        err?.message || "Unable to approve dataset."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Reject a pending dataset.
  function handleRejectDataset(dataset) {
    setRejectingDataset(dataset);
    setRejectionReason("");
    setActionError("");
    setActionSuccess("");
  }

  // Format dataset review statuses.
  function getStatusLabel(status) {
    switch (status) {
      case "pending_review":
        return "Pending Review";
      case "approved":
        return "Approved";
      case "rejected":
        return "Rejected";
      default:
        return status || "Unknown";
    }
  }

  function getStatusStyle(status) {
    switch (status) {
      case "pending_review":
        return "bg-amber-100 text-amber-700";
      case "approved":
        return "bg-green-100 text-green-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B3C5D] sm:text-2xl">
            Dataset Conflict Review
          </h1>

          <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-500">
            Review dataset validation conflicts and notices
            before approving or rejecting submissions.
            Original reported values are preserved for review.
          </p>
        </div>

        <button
          onClick={loadConflicts}
          disabled={loading || actionLoading}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#0B3C5D] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 w-full sm:w-auto"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Action Feedback */}
      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            {actionError}
          </p>
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="text-sm text-green-700">
            {actionSuccess}
          </p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-16">
          <p className="text-sm text-gray-500">
            Loading dataset conflicts...
          </p>
        </div>
      )}

      {/* Page Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">{error}</p>

          <button
            onClick={loadConflicts}
            className="mt-3 rounded-lg bg-[#0B3C5D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#092f49]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && datasets.length === 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7ECEF]">
            <span className="text-2xl">✓</span>
          </div>

          <h2 className="mt-4 text-lg font-semibold text-[#0B3C5D]">
            No datasets to review
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            There are currently no datasets returned by the
            conflict review endpoint.
          </p>

          <button
            onClick={loadConflicts}
            className="mt-5 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#0B3C5D] transition hover:bg-gray-50"
          >
            Refresh datasets
          </button>
        </div>
      )}

      {/* Dataset Records */}
      {!loading && !error && datasets.length > 0 && (
        <div className="space-y-5">
          {datasets.map((dataset) => {
            const datasetId =
              dataset.id || dataset.dataset_id;

            const detail = conflictDetails[datasetId] || {};

            const conflicts = detail.conflicts || [];
            const notices = detail.notices || [];

            const status =
              detail.status || dataset.status || "unknown";

            const isPending = status === "pending_review";

            return (
              <div
                key={datasetId}
                className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
              >
                {/* Dataset Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="wrap-break-word text-base font-semibold leading-6 text-[#0B3C5D] sm:text-lg">
                      {dataset.title ||
                        dataset.dataset_name ||
                        dataset.name ||
                        "Untitled dataset"}
                    </h2>

                    <p className="mt-2 break-all text-xs text-gray-400">
                      ID: {datasetId}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(status)}`}
                  >
                    {getStatusLabel(status)}
                  </span>
                </div>

                {/* Dataset Metadata */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="min-w-0 rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Publisher
                    </p>
                    <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                      {dataset.publisher || "Not specified"}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Uploaded by
                    </p>
                    <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                      {dataset.uploader ||
                        dataset.uploaded_by ||
                        dataset.created_by ||
                        "Not specified"}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Submitted
                    </p>
                    <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                      {dataset.created_at ||
                        dataset.uploaded_at ||
                        dataset.submitted_at ||
                        "Not available"}
                    </p>
                  </div>
                </div>

                {/* Conflict Summary */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3">
                    <p className="text-xs text-red-600">
                      Conflicts
                    </p>
                    <p className="mt-1 text-xl font-semibold text-red-700">
                      {detail.total ?? conflicts.length}
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3">
                    <p className="text-xs text-amber-700">
                      Notices
                    </p>
                    <p className="mt-1 text-xl font-semibold text-amber-700">
                      {notices.length}
                    </p>
                  </div>
                </div>

                {/* Detail Loading Error */}
                {detail.error && (
                  <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="text-sm text-red-700">
                      {detail.error}
                    </p>
                  </div>
                )}

                {/* Conflicts */}
                {conflicts.length > 0 && (
                  <div className="mt-6">
                    <h3 className="font-semibold text-red-700">
                      Data Conflicts
                    </h3>

                    <div className="mt-3 space-y-3">
                      {conflicts.map((conflict, index) => (
                        <div
                          key={`${conflict.code || "conflict"}-${index}`}
                          className="rounded-xl border border-red-200 bg-red-50/50 p-4"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                              {conflict.code ||
                                conflict.type ||
                                "Conflict"}
                            </span>

                            {conflict.sheet && (
                              <span className="text-xs text-gray-500">
                                Sheet: {conflict.sheet}
                              </span>
                            )}
                          </div>

                          <p className="mt-3 wrap-break-word text-sm leading-6 text-gray-700">
                            {conflict.message ||
                              "Conflict details unavailable."}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notices */}
                {notices.length > 0 && (
                  <div className="mt-6">
                    <h3 className="font-semibold text-amber-700">
                      Validation Notices
                    </h3>

                    <div className="mt-3 space-y-3">
                      {notices.map((notice, index) => (
                        <div
                          key={`${notice.code || "notice"}-${index}`}
                          className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700">
                              {notice.code ||
                                notice.type ||
                                "Notice"}
                            </span>

                            {notice.sheet && (
                              <span className="text-xs text-gray-500">
                                Sheet: {notice.sheet}
                              </span>
                            )}
                          </div>

                          <p className="mt-3 wrap-break-word text-sm leading-6 text-gray-700">
                            {notice.message ||
                              "Notice details unavailable."}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No Issues */}
                {!detail.error &&
                  conflicts.length === 0 &&
                  notices.length === 0 && (
                    <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        No conflicts or notices were returned
                        for this dataset.
                      </p>
                    </div>
                  )}

                {/* Review Actions */}
                {isPending && !detail.error && (
                  <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:flex-wrap">

                    <button
                      disabled={actionLoading || editLoading}
                      onClick={() => handleEditDataset(dataset)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      Edit Details
                    </button>

                    <button
                      disabled={actionLoading}
                      onClick={() =>
                        handleApproveDataset(dataset)
                      }
                      className="w-full rounded-lg bg-[#1F7A3F] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {actionLoading
                        ? "Processing..."
                        : "Approve Dataset"}
                    </button>

                    <button
                      disabled={actionLoading}
                      onClick={() =>
                        handleRejectDataset(dataset)
                      }
                      className="w-full rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      Reject Dataset
                    </button>

                  </div>
                )}

                {/* Completed Review */}
                {!isPending && (
                  <div className="mt-6 border-t border-gray-100 pt-4">
                    <p className="text-sm text-gray-500">
                      This dataset is currently{" "}
                      <span className="font-medium text-gray-700">
                        {getStatusLabel(status).toLowerCase()}
                      </span>
                      . Review actions are unavailable.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Dataset Metadata Editor */}
      {editingDataset && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-4">
          <div className="my-auto max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-[#0B3C5D]">
                  Edit Dataset Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Correct the dataset metadata. Uploaded numerical values cannot be edited here.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingDataset(null)}
                disabled={editLoading}
                className="rounded-lg px-3 py-2 text-sm text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
              >
                Close
              </button>
            </div>

            {editError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-700">
                  {editError}
                </p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ["title", "Title"],
                ["publisher", "Publisher"],
                ["dataset_name", "Dataset Name"],
                ["vintage", "Vintage"],
                ["geography", "Geography"],
                ["license", "License"],
                ["last_verified", "Last Verified"],
                ["source_type", "Source Type"],
              ].map(([field, label]) => (
                <div key={field}>
                  <label
                    htmlFor={`edit-${field}`}
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    {label}
                  </label>

                  <input
                    id={`edit-${field}`}
                    type={field === "last_verified" ? "date" : "text"}
                    value={editForm[field] || ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        [field]: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setEditingDataset(null)}
                disabled={editLoading}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveDataset}
                disabled={editLoading}
                className="w-full rounded-lg bg-[#0B3C5D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#092f49] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {editLoading ? "Saving..." : "Save Corrections"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Rejection Modal */}
      {rejectingDataset && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-4">
          <div className="my-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
            <h2 className="text-xl font-semibold text-[#0B3C5D]">
              Reject Dataset
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Are you sure you want to reject{" "}
              <span className="font-medium text-gray-700">
                {rejectingDataset.title ||
                  rejectingDataset.dataset_name ||
                  rejectingDataset.name ||
                  "this dataset"}
              </span>
              ? Please provide a reason. The uploader will need to
              submit a corrected dataset.
            </p>

            <label
              htmlFor="rejection-reason"
              className="mb-2 mt-5 block text-sm font-medium text-gray-700"
            >
              Reason for rejection
            </label>

            <textarea
              id="rejection-reason"
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain why this dataset is being rejected..."
              className="w-full resize-y rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
            />

            {actionError && (
              <p className="mt-2 text-sm text-red-600">
                {actionError}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setRejectingDataset(null);
                  setRejectionReason("");
                  setActionError("");
                }}
                disabled={actionLoading}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={async () => {
                  const datasetId =
                    rejectingDataset.id ||
                    rejectingDataset.dataset_id;

                  const reason = rejectionReason.trim();

                  if (!reason) {
                    setActionError(
                      "A rejection reason is required."
                    );
                    return;
                  }

                  setActionLoading(true);
                  setActionError("");
                  setActionSuccess("");

                  try {
                    await rejectDataset(datasetId, reason);

                    setActionSuccess(
                      "Dataset rejected successfully."
                    );

                    setRejectingDataset(null);
                    setRejectionReason("");

                    await loadConflicts();
                  } catch (err) {
                    setActionError(
                      err?.message ||
                        "Unable to reject dataset."
                    );
                  } finally {
                    setActionLoading(false);
                  }
                }}
                disabled={actionLoading}
                className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminConflicts;
