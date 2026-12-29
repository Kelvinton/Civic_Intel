
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { uploadDataset } from "../../api/api.js";


function AdminDatasetPublish() {
  const location = useLocation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(""); 
  const [previewResult, setPreviewResult] = useState(null);
    

  const {
    file,
    metadata,
    previewRows,
    allRows = [],
    uploadedIndicators = [],
    columnDecisions = [],
    backendPreview = null,
    verification,
    conflicts = [],
    conflictCheckCompleted = false,
  } = location.state || {};

  function formatColumnDecisions(decisions) {
    return decisions.map((decision) => {
      const common = {
        header: decision.header,
        action: decision.action,
        also_headers: decision.also_headers || [],
      };

      if (decision.action === "map") {
        return {
          ...common,
          indicator_key: decision.indicator_key,
        };
      }

      if (decision.action === "ignore") {
        return common;
      }

      return {
        ...common,
        name: decision.name.trim(),
        sector: decision.sector.trim().toLowerCase(),
        category: decision.category.trim(),
        unit: decision.unit.trim(),
        higher_is_better: decision.higher_is_better ?? null,
      };
    });
  }

  async function handleSubmitForReview() {
    if (!conflictCheckCompleted) {
      setSubmitError("Please complete the Q/A conflict check before submitting.");
      return;
    }

    const lastVerified = verification?.verificationDate;

    if (!lastVerified) {
      setSubmitError("A valid verification date is required.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setPreviewResult(null);

    try {
      
      if (
        columnDecisions.some(
          (decision) =>
            !decision.header ||
            !["create", "map", "ignore"].includes(decision.action) ||
            (decision.action === "map" && !decision.indicator_key?.trim()) ||
            (decision.action === "create" &&
              (!decision.name?.trim() ||
                decision.name.trim().length < 2 ||
                decision.name.trim().length > 150 ||
                !decision.sector?.trim() ||
                decision.sector.trim().length < 2 ||
                decision.sector.trim().length > 20 ||
                !decision.category?.trim() ||
                decision.category.trim().length < 2 ||
                decision.category.trim().length > 40 ||
                !decision.unit?.trim() ||
                decision.unit.trim().length > 40))
        )
      ) {
        setSubmitError(
          "Some column decisions are incomplete. Please return to Preview and review them."
        );
        return;
      }

      if (!backendPreview || !Array.isArray(backendPreview.unmatched_columns)) {
        setSubmitError(
          "The original dataset preview is missing. Please return to Preview and try again."
        );
        return;
      }

      const expectedHeaders = backendPreview.unmatched_columns.map(
        (column) => column.header
      );

      const decidedHeaders = columnDecisions.map(
        (decision) => decision.header
      );

      if (
        expectedHeaders.length !== decidedHeaders.length ||
        expectedHeaders.some((header) => !decidedHeaders.includes(header)) ||
        new Set(decidedHeaders).size !== decidedHeaders.length
      ) {
        setSubmitError(
          "Some column decisions are missing or duplicated. Please return to Preview and review them."
        );
        return;
      }

      const formattedDecisions = formatColumnDecisions(columnDecisions);

      const response = await uploadDataset({
        file,
        metadata,
        lastVerified,
        columnDecisions: formattedDecisions,
      });

      setPreviewResult(response);
    } catch (error) {
      setSubmitError(
        error.message || "Unable to submit dataset for review."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!file || !metadata || !previewRows || !verification) {
    return (
      <div className="rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-[#0B3C5D]">
          Publish preview unavailable
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Dataset information is missing. Please restart the upload workflow.
        </p>

        <button
          type="button"
          onClick={() => navigate("/admin-preview/upload")}
          className="mt-5 rounded-full bg-[#1F7A3F] px-6 py-3 text-sm font-semibold text-white"
        >
          Back to Upload
        </button>
      </div>
    );
  }

  
  return (
    <div>
        {/* Workflow steps */}
        <div className="mb-6 w-full overflow-x-auto overscroll-x-contain rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:mb-8 sm:p-5">
        <div className="flex min-w-162.5 items-center justify-between">
            {["Upload", "Metadata", "Preview", "Verification", "Q/A", "Publish"].map(
            (step, index) => (
                <div key={step} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-2">
                    <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                        index <= 5
                        ? "bg-[#1F7A3F] text-white"
                        : "bg-[#E7ECEF] text-gray-500"
                    }`}
                    >
                    {index + 1}
                    </div>

                    <span
                    className={`text-xs font-medium ${
                        index <= 5
                        ? "text-[#1F7A3F]"
                        : "text-gray-400"
                    }`}
                    >
                    {step}
                    </span>
                </div>

                {index !== 5 && (
                    <div className="mx-3 mb-5 h-px flex-1 bg-gray-200" />
                )}
                </div>
            )
            )}
        </div>
        </div>

        {/* Heading */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
            Ready to publish
            </h1>

            <p className="mt-2 text-sm text-gray-500">
                This will move the dataset to the Publish Queue for a deliberate,
                auditable release — it will not go live automatically.
            </p>
        </div>
        {submitError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-3 py-4 text-xs leading-relaxed text-red-700 sm:px-4 sm:text-sm">
            {submitError}
          </div>
        )}

        

        {previewResult && (
        <div className="mb-6 min-w-0 rounded-xl border border-green-200 bg-green-50 p-3 text-xs leading-relaxed text-green-800 sm:p-4 sm:text-sm">
          <p className="font-semibold">Dataset submission successful</p>

          <p className="mt-1">
            Status: {previewResult.status || "Submitted"}
          </p>

          <p className="mt-1 break-all">
            Dataset ID: {previewResult.id}
          </p>
        </div>
      )}

        {/* Indicator review summary */}
        <div className="mb-6 min-w-0 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:mb-8 sm:p-6">
          <h2 className="text-lg font-bold text-[#0B3C5D]">
            Indicator review
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Review the indicators identified in this dataset before publishing.
          </p>

          {uploadedIndicators.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              No indicator information is available.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {uploadedIndicators.map((item, index) => (
                <div
                  key={`${item.indicatorKey || item.indicator}-${index}`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-gray-100 bg-[#E7ECEF] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="wrap-break-word font-semibold text-gray-800">
                      {item.indicator}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {item.indicatorKey || "No indicator key provided"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                      item.status === "existing"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {item.status === "existing"
                      ? "Approved indicator"
                      : "Needs review"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Conflict check summary */}
        <div className="mb-6 min-w-0 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:mb-8 sm:p-6">
          <h2 className="text-lg font-bold text-[#0B3C5D]">
            Conflict check summary
          </h2>

          {!conflictCheckCompleted ? (
            <p className="mt-3 text-sm text-amber-700">
              Conflict check has not been completed. Return to Q/A before proceeding.
            </p>
          ) : conflicts.length === 0 ? (
            <p className="mt-3 text-sm text-green-700">
              Conflict check completed. No matching published records were found.
            </p>
          ) : (
            <>
              <p className="mt-3 text-sm text-amber-700">
                {conflicts.length} matching published record(s) found.
              </p>

              <div className="mt-4 space-y-3">
                {conflicts.map((item, index) => (
                  <div
                    key={`${item.state}-${item.indicatorKey}-${item.year}-${index}`}
                    className="min-w-0 rounded-xl border border-gray-100 bg-[#E7ECEF] p-3 sm:p-4"
                  >
                    <p className="wrap-break-word font-semibold text-gray-800">
                      {item.state} — {item.indicator}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Year: {item.year}
                    </p>

                    <p className="mt-2 text-sm text-gray-700">
                      Existing value: {item.existingValue}
                      {" · "}
                      Uploaded value: {item.uploadedValue}
                    </p>

                    <span
                      className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        item.conflictType === "Same value"
                          ? "bg-gray-100 text-gray-600"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.conflictType}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Dataset review table */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-300 bg-[#E7ECEF] p-3 sm:p-6">
        {previewRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
            No dataset rows available for review.
            </p>
        ) : (
            <div className="w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-137.5 text-sm">
                <thead>
                <tr className="border-b border-gray-300 text-left text-gray-500">
                    <th className="px-3 py-4 font-semibold">State</th>
                    <th className="px-3 py-4 font-semibold">Indicator</th>
                    <th className="px-3 py-4 text-right font-semibold">Value</th>
                    <th className="px-3 py-4 text-right font-semibold">Year</th>
                </tr>
                </thead>

                <tbody>
                {previewRows.map((row, index) => (
                    <tr
                    key={index}
                    className="border-b border-gray-300 last:border-0"
                    >
                    <td className="px-3 py-5 text-gray-800">
                        {row.state || "—"}
                    </td>

                    <td className="px-3 py-5 text-gray-800">
                        {row.indicator || "—"}
                    </td>

                    <td className="px-3 py-5 text-right text-gray-800">
                        {row.value === "" || row.value == null
                        ? "—"
                        : String(row.value)}
                    </td>

                    <td className="px-3 py-5 text-right text-gray-800">
                        {row.year || "—"}
                    </td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
        )}
        </div>

        {/* Navigation */}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
            type="button"
            onClick={() =>
            navigate("/admin-preview/upload/qa", {
              state: {
                file,
                metadata,
                previewRows,
                allRows,
                uploadedIndicators,
                columnDecisions,
                backendPreview,
                verification,
                conflicts,
                conflictCheckCompleted,
              },
            })
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full border border-[#1F7A3F] text-[#1F7A3F] transition hover:bg-green-50"
            aria-label="Back to Q/A"
        >
            <ArrowLeft size={20} />
        </button>

        <button
        type="button"
        onClick={handleSubmitForReview}
        disabled={submitting || !!previewResult}
        className="flex w-full items-center justify-center gap-3 rounded-full bg-[#1F7A3F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-6"
        >
            {submitting
          ? "Submitting..."
          :  previewResult
          ? "Submission Complete"
          : "Send to Review Queue"}
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F7A3F]">
            <ArrowRight size={18} />
            </span>
        </button>
        </div>
    </div>
    );

}


export default AdminDatasetPublish;
