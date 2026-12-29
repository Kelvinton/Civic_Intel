
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getAllPublishedRecords } from "../../api/publishedData.js";

function AdminDatasetQA() {
  const location = useLocation();
  const navigate = useNavigate();

    const [checking, setChecking] = useState(false);
    const [conflicts, setConflicts] = useState([]);
    const [checkError, setCheckError] = useState("");

    const [checkCompleted, setCheckCompleted] = useState(false);
    const [checkedRows, setCheckedRows] = useState(0);
    

    const {
        file,
        metadata,
        previewRows,
        allRows = [],
        uploadedIndicators = [],
        columnDecisions = [],
        backendPreview = null,
        verification,
    } = location.state || {};

    async function runConflictCheck() {
        setChecking(true);
        setCheckError("");
        setConflicts([]);
        setCheckCompleted(false);
        setCheckedRows(0);
        

        try {
            const existingRecords = await getAllPublishedRecords({
            sector: metadata.sector,
            });
            
            const resolvedRows = allRows.filter((row) => {
            const decision = columnDecisions.find(
                (item) =>
                    item.header?.trim().toLowerCase() ===
                    row.indicator?.trim().toLowerCase()
            );

            return decision?.action !== "ignore";
        });

        const foundConflicts = resolvedRows
        .map((uploadedRow) => {
            const existingRow = existingRecords.find(
            (record) =>
                record.state?.trim().toLowerCase() ===
                uploadedRow.state?.trim().toLowerCase() &&
                record.indicator_key?.trim().toLowerCase() ===
                uploadedRow.indicatorKey?.trim().toLowerCase() &&
                Number(record.year) === Number(uploadedRow.year)
            );

            if (!existingRow) return null;

            const existingValue = Number(existingRow.value);
            const uploadedValue = Number(uploadedRow.value);

            return {
            ...uploadedRow,
            existingValue,
            uploadedValue,
            difference: uploadedValue - existingValue,
            conflictType:
                existingValue === uploadedValue
                ? "Same value"
                : "Value changed",
            };
        })
        .filter(Boolean);

            setCheckedRows(resolvedRows.length);

            setConflicts(foundConflicts);
            setCheckCompleted(true);
        } catch (error) {
            setCheckError(
            error.message || "Unable to check for conflicts."
            );
        } finally {
            setChecking(false);
        }
    }

  if (!file || !metadata || !previewRows || !verification) {
    return (
      <div className="rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-[#0B3C5D]">
          Q/A unavailable
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Dataset information is missing. Please restart the upload
          workflow.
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
                        index <= 4
                        ? "bg-[#1F7A3F] text-white"
                        : "bg-[#E7ECEF] text-gray-500"
                    }`}
                    >
                    {index + 1}
                    </div>

                    <span
                    className={`text-xs font-medium ${
                        index <= 4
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

        {/* Q/A heading */}
       <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
            Q/A
        </h1>

        <p className="mt-2 text-sm text-gray-500">
            This dataset will be checked against existing published values
            for conflicts before it can be approved.
        </p>
        </div>

        {/* Conflict check result */}
        <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Dataset Conflict Check
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Compare uploaded rows against existing published records.
                </p>
                </div>

                <button
                type="button"
                onClick={runConflictCheck}
                disabled={checking}
                className="w-full rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-6"
                >
                {checking ? "Checking records..." : "Run Conflict Check"}
                </button>
            </div>

            {checking && (
                <div className="rounded-xl bg-[#E7ECEF] px-3 py-4 text-xs leading-relaxed text-gray-600 sm:px-4 sm:py-5 sm:text-sm">
                Checking uploaded records against published data. Please wait...
                </div>
            )}

            {checkError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
                {checkError}
                </div>
            )}

            {!checking && conflicts.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-5">
                <h3 className="font-semibold text-amber-800">
                    {conflicts.length} potential conflict(s) found
                </h3>

                <p className="mt-1 text-sm text-amber-700">
                    These uploaded rows already have published records
                    for the same state, indicator and year.
                </p>

                <div className="mt-4 w-full overflow-x-auto overscroll-x-contain">
                <table className="w-full min-w-212.5 text-left text-sm">
                    <thead>
                    <tr className="border-b border-amber-200 text-amber-800">
                        <th className="px-3 py-3">State</th>
                        <th className="px-3 py-3">Indicator</th>
                        <th className="px-3 py-3">Existing Value</th>
                        <th className="px-3 py-3">Uploaded Value</th>
                        <th className="px-3 py-3">Difference</th>
                        <th className="px-3 py-3">Status</th>
                    </tr>
                    </thead>

                    <tbody>
                    {conflicts.map((row, index) => (
                        <tr
                        key={index}
                        className="border-b border-amber-100 text-gray-700"
                        >
                        <td className="px-3 py-3">{row.state}</td>

                        <td className="px-3 py-3">
                            <div className="max-w-48 wrap-break-word font-medium text-gray-800">
                                {row.indicator}
                            </div>
                            <span className="mt-1 block text-xs text-gray-500">
                                {row.indicatorKey}
                            </span>
                        </td>

                        <td className="px-3 py-3">
                            {row.existingValue}
                        </td>

                        <td className="px-3 py-3 font-semibold">
                            {row.uploadedValue}
                        </td>

                        <td className="px-3 py-3">
                            {row.difference > 0 ? "+" : ""}
                            {row.difference.toFixed(2)}
                        </td>

                        <td className="px-3 py-3">
                            <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                row.conflictType === "Same value"
                                ? "bg-gray-100 text-gray-600"
                                : "bg-amber-100 text-amber-800"
                            }`}
                            >
                            {row.conflictType}
                            </span>
                        </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
                </div>
            )}

            {!checking && !checkError && checkCompleted && (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-xl bg-[#E7ECEF] p-3 sm:p-4">
                    <p className="text-xs text-gray-500">Uploaded rows checked</p>
                    <p className="mt-1 text-2xl font-bold text-[#0B3C5D]">
                        {checkedRows}
                    </p>
                    </div>

                    <div className="rounded-xl bg-amber-50 p-3 sm:p-4">
                    <p className="text-xs text-amber-700">Matching published records</p>
                    <p className="mt-1 text-2xl font-bold text-amber-800">
                        {conflicts.length}
                    </p>
                    </div>

                    <div className="rounded-xl bg-green-50 p-3 sm:p-4">
                    <p className="text-xs text-green-700">No existing matches</p>
                    <p className="mt-1 text-2xl font-bold text-green-800">
                        {Math.max(checkedRows - conflicts.length, 0)}
                    </p>
                    </div>
                </div>
            )}

            {!checking && !checkError && conflicts.length === 0 && (
                <div className="rounded-xl border border-gray-200 bg-[#E7ECEF] px-3 py-4 text-xs leading-relaxed text-gray-600 sm:px-4 sm:py-5 sm:text-sm">
                {checkCompleted
                    ? "Conflict check completed. No matching published records were found."
                    : 'No conflicts have been checked yet. Click "Run Conflict Check" to begin.'}
                </div>
            )}
        </div>

        {/* Navigation */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
        <button
            type="button"
            onClick={() =>
            navigate("/admin-preview/upload/verification", {
                state: {
                    file,
                    metadata,
                    previewRows,
                    allRows,
                    uploadedIndicators,
                    columnDecisions,
                    backendPreview,
                    verification,
                    
                },
            })
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full border border-[#1F7A3F] text-[#1F7A3F] transition hover:bg-green-50"
            aria-label="Back to verification"
        >
            <ArrowLeft size={20} />
        </button>

        <button
            type="button"
            onClick={() =>
                navigate("/admin-preview/upload/publish", {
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
                        conflictCheckCompleted: checkCompleted,
                    },
                })
            }
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F7A3F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#176332] sm:w-auto sm:px-8"
        >
            Continue
            <ArrowRight size={16} />
        </button>
        </div>
    </div>
    );

}

export default AdminDatasetQA;
