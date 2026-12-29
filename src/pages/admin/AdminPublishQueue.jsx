

import { useEffect, useState } from "react";
import {
  getPublishQueue,
  publishDataset,
  scheduleDataset,
  withdrawPublication,
} from "../../api/api.js";

const publicationTargets = [
  { key: "dashboard", label: "Dashboard" },
  { key: "state_profiles", label: "State Profiles" },
  { key: "comparison_data", label: "Comparison Data" },
  { key: "media", label: "Media" },
];

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AdminPublishQueue() {
  const [datasets, setDatasets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTargets, setSelectedTargets] = useState({});
  const [publishingId, setPublishingId] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [publishMessage, setPublishMessage] = useState("");
  const [scheduleDates, setScheduleDates] = useState({});

  useEffect(() => {
    async function loadPublishQueue() {
      try {
        setLoading(true);
        setError("");

        const response = await getPublishQueue({
          limit: 20,
          offset: 0,
        });

        setDatasets(response?.items || []);
        setTotal(response?.total || 0);
      } catch (err) {
        setError(
          err.message || "Unable to load the publish queue."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPublishQueue();
  }, []);

  

    const handlePublish = async (dataset) => {
        const targets = selectedTargets[dataset.id] || [];
        const unavailableTargets = targets.filter((target) => {
            const targetInfo = dataset.targets?.find(
                (item) => item.target === target
            );

            return (
                targetInfo?.state === "live" ||
                targetInfo?.state === "published"
            );
        });

        if (unavailableTargets.length > 0) {
            setPublishMessage(
              "Some selected targets are already published. Please refresh the queue and select available targets."
            );
            return;
        }

        if (targets.length === 0) {
        setPublishMessage("Please select at least one publication target.");
        return;
        }

        if (!dataset.publishable) {
        setPublishMessage("This dataset is not ready for publication.");
        return;
        }

        try {
        setPublishingId(dataset.id);
        setActionType("publish");
        setPublishMessage("");

        await publishDataset(dataset.id, targets);

        setSelectedTargets((previous) => ({
          ...previous,
          [dataset.id]: [],
        }));

        setScheduleDates((previous) => ({
          ...previous,
          [dataset.id]: "",
        }));

        setPublishMessage(
            `${dataset.title || dataset.dataset_name} published successfully.`
        );

        // Refresh the queue after successful publication.
        try {
            const response = await getPublishQueue({
            limit: 20,
            offset: 0,
            });

            setDatasets(response?.items || []);
            setTotal(response?.total || 0);
        } catch {
            setPublishMessage(
            "Publication succeeded, but the queue could not refresh. Please reload the page."
            );
        }
        } catch (err) {
        setPublishMessage(
            err.message || "Unable to publish this dataset."
        );
        } finally {
            setPublishingId(null);
            setActionType(null);
        }

        
    };

    const handleSchedule = async (dataset) => {
        const targets = selectedTargets[dataset.id] || [];
        const unavailableTargets = targets.filter((target) => {
          const targetInfo = dataset.targets?.find(
              (item) => item.target === target
          );

          return (
              targetInfo?.state === "live" ||
              targetInfo?.state === "published" 
              
          );
      });

      if (unavailableTargets.length > 0) {
          setPublishMessage(
            "Some selected targets are already published. Please refresh the queue and select available targets."
          );
          return;
      }
        const scheduleDate = scheduleDates[dataset.id] || "";

        if (targets.length === 0) {
            setPublishMessage("Please select at least one publication target.");
            return;
        }

        if (!scheduleDate) {
            setPublishMessage("Please select a date and time.");
            return;
        }

        if (new Date(scheduleDate).getTime() <= Date.now()) {
        setPublishMessage("Please select a future date and time.");
        return;
        }

        if (!dataset.publishable) {
            setPublishMessage("This dataset is not ready for publication.");
            return;
        }

        try {
            setPublishingId(dataset.id);
            setActionType("schedule");
            setPublishMessage("");

            await scheduleDataset(
            dataset.id,
            targets,
            new Date(scheduleDate).toISOString()
            );

            setSelectedTargets((previous) => ({
            ...previous,
            [dataset.id]: [],
            }));

            setScheduleDates((previous) => ({
                ...previous,
                [dataset.id]: "",
            }));

            setPublishMessage(
            `${dataset.title || dataset.dataset_name} scheduled successfully.`
            );

            // Refresh the queue after successful scheduling.
            try {
                const response = await getPublishQueue({
                    limit: 20,
                    offset: 0,
                });

                setDatasets(response?.items || []);
                setTotal(response?.total || 0);
            } catch {
                setPublishMessage(
                  "Scheduling succeeded, but the queue could not refresh. Please reload the page."
                );
            }
        } catch (err) {
            setPublishMessage(
                err.message || "Unable to schedule this dataset."
            );
        } finally {
            setPublishingId(null);
            setActionType(null);
        }
    };

        const handleWithdraw = async (dataset, target) => {
        const datasetName = dataset.title || dataset.dataset_name;

        const confirmed = window.confirm(
            `Are you sure you want to withdraw "${datasetName}" from ${target}?`
        );

        if (!confirmed) return;

        try {
            setPublishingId(dataset.id);
            setActionType("withdraw");
            setPublishMessage("");

            await withdrawPublication(dataset.id, target);

            setPublishMessage(
                `${datasetName} withdrawn from ${target} successfully.`
            );

            // Refresh the queue after successful withdrawal.
            try {
                const response = await getPublishQueue({
                    limit: 20,
                    offset: 0,
                });

                setDatasets(response?.items || []);
                setTotal(response?.total || 0);
            } catch {
                setPublishMessage(
                    "Withdrawal succeeded, but the queue could not refresh. Please reload the page."
                );
            }
        } catch (err) {
            setPublishMessage(
                err.message || "Unable to withdraw this publication."
            );
        } finally {
            setPublishingId(null);
            setActionType(null);
        }
    };

  return (
    <section>
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
          Publish Queue
        </h1>

        <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
          Approved datasets waiting for deliberate release.
          Publishing is explicit per-target and fully auditable —
          nothing goes live automatically.
        </p>
      </div>

      {/* Loading state */}
      {loading && (
        <p className="mt-8 text-sm text-gray-500">
          Loading publish queue...
        </p>
      )}

      {/* Error state */}
      {error && (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Dataset list */}
      {!loading && !error && (
        <div className="mt-8 space-y-5">
          <p className="text-sm text-gray-500">
            {total} dataset(s) in the publish queue.
          </p>
          {publishMessage && (
              <div
                  className={`rounded-lg border p-3 text-xs leading-relaxed sm:text-sm ${
                  publishMessage.toLowerCase().includes("successfully") ||
                  publishMessage.toLowerCase().includes("succeeded")
                      ? "border-green-200 bg-green-50 text-green-700"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
              >
                  {publishMessage}
              </div>
          )}

          {datasets.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-5 text-center sm:p-10">
              <h2 className="font-semibold text-[#0B3C5D]">
                No datasets waiting for publication
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
                Approved datasets will appear here when they are
                ready for publication.
              </p>
            </div>
        ) : (
            datasets.map((dataset) => {
              const targetStates = publicationTargets.map((target) => {
                  const targetInfo = dataset.targets?.find(
                      (item) => item.target === target.key
                  );

                  return targetInfo?.state || "not_published";
              });

              const publishedTargets = targetStates.filter(
                  (state) => state === "live" || state === "published"
              ).length;

              const scheduledTargets = targetStates.filter(
                  (state) => state === "scheduled"
              ).length;

              const totalTargets = publicationTargets.length;

              const publicationStatus =
              publishedTargets === totalTargets
                  ? "Fully published"
                  : publishedTargets > 0 && scheduledTargets > 0
                  ? "Partially published & scheduled"
                  : publishedTargets > 0
                  ? "Partially published"
                  : scheduledTargets === totalTargets
                  ? "Fully scheduled"
                  : scheduledTargets > 0
                  ? "Scheduled"
                  : "Ready for publication";

              return (
              <article
                key={dataset.id}
                className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-6"
              >

                {/* Publication progress status */}
                <div className="mb-4">
                <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                    publicationStatus === "Fully published"
                        ? "bg-green-50 text-green-700"
                        : publicationStatus === "Partially published" || publicationStatus === "Partially published & scheduled"
                        ? "bg-blue-50 text-blue-700"
                        : publicationStatus === "Scheduled" || publicationStatus === "Fully scheduled"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                >
                    {publicationStatus}
                </span>
                </div>

                {/* Dataset information */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="wrap-break-word text-base font-semibold text-[#0B3C5D] sm:text-lg">
                      {dataset.title || dataset.dataset_name}
                    </h2>

                    <p className="mt-1 wrap-break-word text-xs text-gray-500 sm:text-sm">
                      {dataset.publisher || "Publisher not available"}
                    </p>

                    <p className="mt-3 text-xs text-gray-400">
                      Approved: {formatDate(dataset.reviewed_at)}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                    Approved
                  </span>
                </div>

                {/* Dataset metadata */}
                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-gray-100 pt-5 text-sm min-[400px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-400">
                      Vintage
                    </p>
                    <p className="mt-1 font-medium text-gray-700">
                      {dataset.vintage || "Not available"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">
                      Geography
                    </p>
                    <p className="mt-1 font-medium text-gray-700">
                      {dataset.geography || "Not available"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">
                      Records
                    </p>
                    <p className="mt-1 font-medium text-gray-700">
                      {dataset.value_count ?? 0}
                    </p>
                  </div>
                </div>

                
                {/* Publication targets */}
                <div className="mt-6 border-t border-gray-100 pt-5">
                <h3 className="text-sm font-semibold text-gray-700">
                    Publication targets
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                    Select where this dataset should be published.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                    {publicationTargets.map((target) => {
                    const targetInfo = dataset.targets?.find(
                        (item) => item.target === target.key
                    );

                    const state = targetInfo?.state || "not_published";

                    const isPublished = state === "live" || state === "published";
                    const isScheduled = state === "scheduled";

                    const isDisabled = isPublished || !dataset.publishable;

                    const isSelected = !isDisabled && selectedTargets[dataset.id]?.includes(target.key);

                    return (
                      <div
                          key={target.key}
                          className="flex items-center gap-2"
                      >
                          <button
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                  setSelectedTargets((previous) => {
                                      const current = previous[dataset.id] || [];

                                      const updated = current.includes(target.key)
                                          ? current.filter((item) => item !== target.key)
                                          : [...current, target.key];

                                      return {
                                          ...previous,
                                          [dataset.id]: updated,
                                      };
                                  });
                              }}
                              className={`max-w-full rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                                  isPublished
                                      ? "cursor-not-allowed border-green-200 bg-green-50 text-green-700"
                                      : isSelected
                                      ? "border-[#0B3C5D] bg-[#0B3C5D] text-white"
                                      : isScheduled
                                      ? "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-400"
                                      : "border-gray-200 bg-gray-100 text-gray-600 hover:border-[#0B3C5D] hover:text-[#0B3C5D]"
                              } ${
                                  isDisabled && !isPublished
                                      ? "cursor-not-allowed opacity-50"
                                      : ""
                              }`}
                          >
                              {target.label}
                              {" · "}
                              {isPublished
                                  ? "Published"
                                  : isScheduled
                                  ? "Scheduled"
                                  : "Not published"}
                              {isSelected ? " ✓" : ""}
                          </button>

                          {isPublished && (
                              <button
                                  type="button"
                                  onClick={() => handleWithdraw(dataset, target.key)}
                                  disabled={publishingId !== null}
                                  className="rounded-full border border-red-200 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                  {publishingId === dataset.id && actionType === "withdraw"
                                  ? "Withdrawing..."
                                  : "Withdraw"}
                              </button>
                          )}
                        </div>
                    );
                    })}
                </div>
                </div>

                
                
                {/* Publication actions */}
                <div className="mt-5 flex min-w-0 flex-col gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    {dataset.publishable ? (
                    <p className="text-sm font-medium text-green-700">
                      {publishedTargets === totalTargets
                      ? "All targets are published"
                      : publishedTargets > 0 && scheduledTargets > 0
                      ? "Some targets are published or scheduled"
                      : scheduledTargets === totalTargets
                      ? "All targets are scheduled"
                      : scheduledTargets > 0
                      ? "Some targets are scheduled"
                      : publishedTargets > 0
                      ? "Ready to publish to remaining targets"
                      : "Ready for publication"}
                    </p>
                    ) : (
                    <p className="wrap-break-word text-xs leading-relaxed text-red-600 sm:text-sm">
                        {dataset.blocked_reason ||
                        "This dataset cannot currently be published."}
                    </p>
                    )}
                </div>

                <input
                type="datetime-local"
                value={scheduleDates[dataset.id] || ""}
                onChange={(e) =>
                    setScheduleDates((previous) => ({
                    ...previous,
                    [dataset.id]: e.target.value,
                    }))
                }
                className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-700 sm:w-auto sm:text-sm"
                />
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
                <button
                    type="button"
                    onClick={() => handlePublish(dataset)}
                    disabled={
                    !dataset.publishable ||
                    !selectedTargets[dataset.id]?.length ||
                    publishingId !== null
                    }
                   className="w-full rounded-lg bg-[#0B3C5D] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#092F49] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-5 sm:text-sm"
                >
                    {publishingId === dataset.id && actionType === "publish"
                    ? "Publishing..."
                    : "Publish Now"}
                </button>

                <button
                type="button"
                onClick={() => handleSchedule(dataset)}
                disabled={
                    !dataset.publishable ||
                    !selectedTargets[dataset.id]?.length ||
                    !scheduleDates[dataset.id] ||
                    publishingId !== null
                }
                className="w-full rounded-lg border border-[#0B3C5D] px-4 py-2.5 text-xs font-medium text-[#0B3C5D] transition hover:bg-[#0B3C5D] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-5 sm:text-sm"
                >
                {publishingId === dataset.id && actionType === "schedule"
                ? "Scheduling..."
                : "Schedule Publish"}
                </button>
                </div>
                </div>

                </article>
                );
            })
          )}
        </div>
      )}
    </section>
  );
}

export default AdminPublishQueue;
