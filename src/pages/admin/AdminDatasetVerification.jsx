
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight,  } from "lucide-react";

function AdminDatasetVerification() {
  const location = useLocation();
  const navigate = useNavigate();

    const {
        file,
        metadata,
        previewRows,
        allRows = [],
        uploadedIndicators = [],
        columnDecisions = [],
        backendPreview = null,
    } = location.state || {};

  const [verifiedAgainstSource, setVerifiedAgainstSource] = useState(
    "Yes - matches source"
  );

  const [verificationDate, setVerificationDate] = useState(
    metadata?.last_verified || new Date().toISOString().slice(0, 10)
  );

  if (!file || !metadata || !previewRows) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-semibold text-[#0B3C5D]">
          Verification
        </h2>

        <p className="mt-3 text-gray-600">
          No dataset information was found. Please start the upload
          process again.
        </p>

        <button
          onClick={() => navigate("/admin-preview/upload")}
          className="mt-5 rounded-lg bg-[#0B3C5D] px-5 py-2 text-white"
        >
          Back to Upload
        </button>
      </div>
    );
  }

  
    return (
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
            {/* Stepper */}
            <div className="mb-6 w-full overflow-x-auto overscroll-x-contain rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:mb-8 sm:p-5">
                <div className="flex min-w-162.5 items-center justify-between">
                    {["Upload", "Metadata", "Preview", "Verification", "Q/A", "Publish"].map(
                    (step, index) => (
                        <div key={step} className="flex flex-1 items-center">
                        <div className="flex flex-col items-center gap-2">
                            <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                                index <= 3
                                ? "bg-[#1F7A3F] text-white"
                                : "bg-[#E7ECEF] text-gray-500"
                            }`}
                            >
                            {index + 1}
                            </div>

                            <span
                            className={`text-xs font-medium ${
                                index <= 3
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


            {/* Verification card */}
            <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-6 lg:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#0B3C5D]">
                Data Verification
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                Confirm that the uploaded dataset has been checked against
                its original source.
                </p>
            </div>

            
            <div className="space-y-6">
            {/* Indicator review */}
            <div className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-5">
                <h2 className="text-base font-semibold text-[#0B3C5D]">
                Indicator Review
                </h2>

                <p className="min-w-0 wrap-break-word font-medium text-gray-900">
                Review the indicators identified in the uploaded dataset.
                </p>

                <div className="mt-4 space-y-3">
                {uploadedIndicators.map((item, index) => (
                    <div
                    key={`${item.indicator}-${index}`}
                    className="flex flex-col gap-2 rounded-lg border border-gray-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                    <div>
                        <p className="text-sm font-medium text-gray-800">
                        {item.indicator}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                        {item.indicatorKey || "No indicator key provided"}
                        </p>
                    </div>

                    <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        item.status === "existing"
                            ? "bg-green-50 text-[#1F7A3F]"
                            : "bg-amber-50 text-amber-700"
                        }`}
                    >
                        {item.status === "existing"
                        ? "Approved"
                        : "Needs review"}
                    </span>
                    </div>
                ))}
                </div>
            </div>

            {/* Verified against source */}
            <div>
                <label
                htmlFor="verifiedAgainstSource"
                className="mb-2 block text-sm font-medium text-gray-700"
                >
                Verified against original found:
                </label>

                <select
                id="verifiedAgainstSource"
                value={verifiedAgainstSource}
                onChange={(e) => setVerifiedAgainstSource(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
                >
                <option value="Yes - matches source">
                    Yes - matches source
                </option>
                <option value="Yes - discrepancies noted">
                    Yes - discrepancies noted
                </option>
                <option value="No - not verified">
                    No - not verified
                </option>
                </select>
            </div>

            {/* Verification date */}
            <div>
                <label
                htmlFor="verificationDate"
                className="mb-2 block text-sm font-medium text-gray-700"
                >
                Verification date:
                </label>

                <input
                id="verificationDate"
                type="date"
                value={verificationDate}
                onChange={(e) => setVerificationDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#0B3C5D] focus:ring-2 focus:ring-[#0B3C5D]/10"
                />
            </div>
            </div>

            
            {/* Navigation */}
            <div className="mt-8 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
            <button
                type="button"
                onClick={() =>
                navigate("/admin-preview/upload/preview", {
                    state: {
                        file,
                        metadata,
                        previewRows,
                        allRows,
                        uploadedIndicators,
                        columnDecisions,
                        backendPreview,
                    },
                })
                }
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#1F7A3F] text-[#1F7A3F] transition hover:bg-green-50"
                aria-label="Back to preview"
            >
                <ArrowLeft size={20} />
            </button>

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
                        verification: {
                            verifiedAgainstSource,
                            verificationDate,
                        },
                    },
                })
                }
                className="flex items-center gap-2 rounded-full bg-[#1F7A3F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-40 w-full justify-center sm:w-auto sm:px-8"
            >
                Continue 
                <ArrowRight size={20} />
            </button>
            </div>

            </div>
        </div>
    );

}

export default AdminDatasetVerification;
