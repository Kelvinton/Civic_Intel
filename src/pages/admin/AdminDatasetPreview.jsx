
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { ArrowLeft, ArrowRight, FileSpreadsheet } from "lucide-react";
import {
  apiRequest,
  previewDatasetUpload,
} from "../../api/api.js";

function AdminDatasetPreview() {
  const location = useLocation();
  const navigate = useNavigate();

  const file = location.state?.file;
  const metadata = location.state?.metadata;
  const fileUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : ""),
    [file]
    );

    useEffect(() => {
    return () => {
        if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
    }, [fileUrl]);

  const [rows, setRows] = useState([]);
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvedIndicators, setApprovedIndicators] = useState([]);
  const [uploadedIndicators, setUploadedIndicators] = useState([]);
  const [backendPreview, setBackendPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [columnDecisions, setColumnDecisions] = useState([]);

  const [modal, setModal] = useState({
    open: false,
    type: "alert",
    title: "",
    message: "",
    onConfirm: null,
  });
  const updateColumnDecision = (header, updates) => {
    setColumnDecisions((previous) =>
      previous.map((decision) =>
        decision.header === header
          ? { ...decision, ...updates }
          : decision
      )
    );
  };
  const showModal = ({
    type = "alert",
    title,
    message,
    onConfirm = null,
  }) => {
    setModal({
      open: true,
      type,
      title,
      message,
      onConfirm,
    });
  };

  const closeModal = () => {
    setModal({
      open: false,
      type: "alert",
      title: "",
      message: "",
      onConfirm: null,
    });
  };

  const handleModalConfirm = () => {
    const action = modal.onConfirm;
    closeModal();
    action?.();
  };

   

  const matchedIndicators = useMemo(() => {
    return uploadedIndicators.map((uploaded) => {
      const match = approvedIndicators.find((approved) => {
        if (uploaded.indicatorKey) {
          return (
            String(approved.key || "").trim().toLowerCase() ===
            uploaded.indicatorKey.trim().toLowerCase()
          );
        }

        return (
          String(approved.name || "").trim().toLowerCase() ===
          uploaded.indicator.trim().toLowerCase()
        );
      });

      const sectorMatches =
        match &&
        String(match.sector || "").trim().toLowerCase() ===
          String(metadata?.sector || "").trim().toLowerCase();

      return {
        ...uploaded,
        approvedMatch: match || null,
        status: !match
          ? "new"
          : sectorMatches
            ? "existing"
            : "wrong-sector",
      };
    });
  }, [uploadedIndicators, approvedIndicators, metadata?.sector]);
  const [indicatorLoading, setIndicatorLoading] = useState(true);
  const [indicatorError, setIndicatorError] = useState("");

  useEffect(() => {
    const fetchIndicators = async () => {
      try {
        const data = await apiRequest("/indicators");

        setApprovedIndicators(Array.isArray(data) ? data : []);
      } catch (error) {
        setIndicatorError(
          error.message || "Unable to load approved indicators."
        );
      } finally {
        setIndicatorLoading(false);
      }
    };

    fetchIndicators();
  }, []);

  useEffect(() => {
    const fetchBackendPreview = async () => {
      if (!file) return;

      setPreviewLoading(true);
      setPreviewError("");

      try {
        const data = await previewDatasetUpload(file);
          setBackendPreview(data);

          setColumnDecisions(
            (data.unmatched_columns || []).map((column) => ({
              header: column.header,
              action: column.suggested_action || "create",
              indicator_key: column.suggested_indicator_key || "",
              name: column.name || column.header,
              sector: metadata?.sector || "",
              category: "",
              unit: column.unit || "",
              higher_is_better: null,
              also_headers: column.also_headers || [],
            }))
        );
      } catch (error) {
        setPreviewError(
          error.message || "Unable to generate backend preview."
        );
      } finally {
        setPreviewLoading(false);
      }
    };

    fetchBackendPreview();
  }, [file, metadata?.sector]);

  

  useEffect(() => {
    const readFile = async () => {
      if (!file) {
        setLoading(false);
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });

        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

        const data = XLSX.utils.sheet_to_json(firstSheet, {
          defval: "",
        });

        if (!data.length) {
          setError("No data rows were found in this file.");
          return;
        }

        const getValue = (row, possibleNames) => {
          const key = Object.keys(row).find((column) =>
            possibleNames.includes(column.trim().toLowerCase())
          );

          return key ? row[key] : "";
        };

        const previewRows = data.slice(0, 10).map((row) => ({
          state: getValue(row, ["state", "states", "location"]),
          indicator: getValue(row, ["indicator", "indicator name", "metric"]),
          indicatorKey: getValue(row, [
            "indicator key",
            "indicator_key",
            "indicatorkey",
          ]),
          value: getValue(row, ["value", "result", "rate"]),
          year: getValue(row, ["year", "vintage"]),
        }));

        setRows(previewRows);

        const allDatasetRows = data.map((row) => ({
          state: getValue(row, ["state", "states", "location"]),
          indicator: getValue(row, ["indicator", "indicator name", "metric"]),
          indicatorKey: getValue(row, [
            "indicator key",
            "indicator_key",
            "indicatorkey",
          ]),
          value: getValue(row, ["value", "result", "rate"]),
          year: getValue(row, ["year", "vintage"]),
        }));

        setAllRows(allDatasetRows);
        const uniqueIndicators = new Map();

          data.forEach((row) => {
            const indicator = getValue(row, [
              "indicator",
              "indicator name",
              "metric",
            ]);

            const indicatorKey = getValue(row, [
              "indicator key",
              "indicator_key",
              "indicatorkey",
            ]);

            if (!indicator) return;

            const identifier = String(
              indicatorKey || indicator
            ).trim().toLowerCase();

            if (!uniqueIndicators.has(identifier)) {
              uniqueIndicators.set(identifier, {
                indicator: String(indicator).trim(),
                indicatorKey: String(indicatorKey).trim(),
              });
            }
          });

          setUploadedIndicators([...uniqueIndicators.values()]);
      } catch {
        setError("Unable to read this dataset. Please check the file format.");
        } finally {
        setLoading(false);
      }
    };

    readFile();
  }, [file]);

  const handleContinue = () => {
    const wrongSectorIndicators = matchedIndicators.filter(
      (item) => item.status === "wrong-sector"
    );

    if (wrongSectorIndicators.length > 0) {
      showModal({
        type: "alert",
        title: "Sector Mismatch",
        message: `The following indicators do not belong to the selected ${metadata.sector} sector:\n\n${wrongSectorIndicators
          .map(
            (item) =>
              `${item.indicator} belongs to ${item.approvedMatch?.sector}`
          )
          .join("\n")}\n\nPlease correct the dataset or select the appropriate sector before continuing.`,
      });

      return;
}

    for (const column of backendPreview?.unmatched_columns || []) {
      const decision = columnDecisions.find(
        (item) => item.header === column.header
      );

      if (!decision) {
        showModal({
          type: "alert",
          title: "Decision Required",
          message: `Please make a decision for "${column.header}" before continuing.`,
        });
        return;
      }
      if (decision.action === "map" && !decision.indicator_key) {
        showModal({
          type: "alert",
          title: "Indicator Required",
          message: `Please select an existing indicator for "${column.header}".`,
        });
        return;
      }

      if (decision.action === "create") {
        if (!decision.name?.trim() || decision.name.trim().length < 2) {
          showModal({
            type: "alert",
            title: "Indicator Name Required",
            message: `Please enter a valid indicator name for "${column.header}".`,
          });
          return;
        }

        if (!decision.sector?.trim() || decision.sector.trim().length < 2) {
          showModal({
            type: "alert",
            title: "Sector Required",
            message: `Please enter a valid sector for "${column.header}".`,
          });
          return;
        }

        if (
          decision.sector.trim().toLowerCase() !==
          metadata.sector.trim().toLowerCase()
        ) {
          showModal({
            type: "alert",
            title: "Sector Mismatch",
            message: `The new indicator "${decision.name}" must belong to the selected ${metadata.sector} sector.`,
          });
          return;
        }

        if (!decision.category?.trim() || decision.category.trim().length < 2) {
          showModal({
            type: "alert",
            title: "Category Required",
            message: `Please enter a valid category for "${column.header}".`,
          });
          return;
        }

        if (!decision.unit?.trim()) {
          showModal({
            type: "alert",
            title: "Unit Required",
            message: `Please enter a unit for "${column.header}".`,
          });
          return;
        }
      }
    }

    const permanentDecisions = columnDecisions.filter(
      (decision) => decision.action === "map" || decision.action === "ignore"
    );

    if (permanentDecisions.length > 0) {
      const decisionSummary = permanentDecisions
        .map((decision) => {
          if (decision.action === "map") {
            const indicator = approvedIndicators.find(
              (item) => item.key === decision.indicator_key
            );

            return `${decision.header} → Map to ${
              indicator?.name || decision.indicator_key
            }`;
          }

          return `${decision.header} → Ignore`;
        })
        .join("\n");

      showModal({
        type: "confirm",
        title: "Confirm Column Decisions",
        message: `These decisions will permanently affect future dataset uploads after a successful upload:\n\n${decisionSummary}\n\nDo you want to continue?`,
        onConfirm: () => {
          navigate("/admin-preview/upload/verification", {
            state: {
              file,
              metadata,
              previewRows: rows,
              allRows,
              uploadedIndicators: matchedIndicators,
              columnDecisions,
              backendPreview,
            },
          });
        },
      });

      return;
    }

    navigate("/admin-preview/upload/verification", {
      state: {
        file,
        metadata,
        previewRows: rows,
        allRows,
        uploadedIndicators: matchedIndicators,
        columnDecisions,
        backendPreview,
      },
    });
  };

  if (!file || !metadata) {
    return (
      <div className="rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-[#0B3C5D]">
          Preview unavailable
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Please upload a file and complete the metadata first.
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
                      index <= 2
                        ? "bg-[#1F7A3F] text-white"
                        : "bg-[#E7ECEF] text-gray-500"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      index <= 2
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
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3C5D]">
          Preview
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
          Parsed rows before verification. Raw file remains preserved
          regardless of edits here.
        </p>
      </div>

      
      {/* Column Decisions */}
      <div className="mb-6 min-w-0 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Column Decisions
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-gray-500 sm:text-sm">
            Review indicators that the backend could not automatically match.
            Choose how CivicIntel should handle each column.
          </p>
        </div>

        {previewLoading ? (
          <p className="text-sm text-gray-500">
            Loading unmatched columns...
          </p>
        ) : previewError ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {previewError}
          </p>
        ) : !backendPreview?.unmatched_columns?.length ? (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-[#1F7A3F]">
            No unmatched columns require decisions.
          </p>
        ) : (
          <div className="space-y-4">
            {backendPreview.unmatched_columns.map((column, index) => {
              const decision = columnDecisions.find(
                (item) => item.header === column.header
              );

              return (
                <div
                  key={`${column.header}-${index}`}
                  className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {column.header}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Suggested action: {column.suggested_action || "create"}
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      Decision required
                    </span>
                  </div>

                  <div className="mt-4">
                    <label className="mb-2 block text-xs font-semibold text-gray-600">
                      Action
                    </label>

                    <select
                      value={decision?.action || "create"}
                      onChange={(event) =>
                        updateColumnDecision(column.header, {
                          action: event.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#1F7A3F]"
                    >
                      <option value="create">Create new indicator</option>
                      <option value="map">Map to existing indicator</option>
                      <option value="ignore">Ignore this column</option>
                    </select>
                  </div>


                  {decision?.action === "create" && (
                    <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-gray-600">
                          Indicator Name
                        </label>
                        <input
                          type="text"
                          value={decision?.name || column.name || column.header}
                          onChange={(event) =>
                            updateColumnDecision(column.header, {
                              name: event.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#1F7A3F]"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-gray-600">
                          Sector
                        </label>
                        <input
                          type="text"
                          value={metadata?.sector || ""}
                          readOnly
                          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-semibold text-gray-600">
                          Category
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Literacy"
                          value={decision?.category || ""}
                          onChange={(event) =>
                            updateColumnDecision(column.header, {
                              category: event.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#1F7A3F]"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-semibold text-gray-600">
                          Unit
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. %"
                          value={decision?.unit || ""}
                          onChange={(event) =>
                            updateColumnDecision(column.header, {
                              unit: event.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#1F7A3F]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-2 block text-xs font-semibold text-gray-600">
                          Higher value is better?
                        </label>
                        <select
                          value={
                            decision?.higher_is_better === null
                              ? ""
                              : String(decision?.higher_is_better)
                          }
                          onChange={(event) =>
                            updateColumnDecision(column.header, {
                              higher_is_better:
                                event.target.value === ""
                                  ? null
                                  : event.target.value === "true",
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#1F7A3F]"
                        >
                          <option value="">Not specified</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                        <p className="mt-1 text-xs text-gray-400">
                          This determines whether CivicIntel can describe an indicator as better or worse.
                        </p>
                      </div>
                    </div>
                  )}

                  {decision?.action === "map" && (
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Map to existing indicator
                      </label>

                      {indicatorLoading ? (
                        <p className="text-sm text-gray-500">
                          Loading indicators...
                        </p>
                      ) : (
                        <select
                          value={decision?.indicator_key || ""}
                          onChange={(e) =>
                            updateColumnDecision(column.header, {
                              indicator_key: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="">Select an indicator</option>

                          {approvedIndicators
                            .filter(
                              (indicator) =>
                                String(indicator.sector || "").trim().toLowerCase() ===
                                String(metadata?.sector || "").trim().toLowerCase()
                            )
                            .map((indicator) => (
                              <option
                                key={indicator.key}
                                value={indicator.key}
                              >
                                {indicator.name} ({indicator.key})
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  )}

                </div>

                
              );
            })}
          </div>
        )}
      </div>


      {/* Indicator matching */}
      <div className="mb-6 min-w-0 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-[#0B3C5D]">
            Indicator Matching
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-gray-500 sm:text-sm">
            Check how the indicators in your dataset compare with CivicIntel's
            approved indicator catalogue.
          </p>
        </div>

        {indicatorLoading ? (
          <p className="text-sm text-gray-500">
            Loading approved indicators...
          </p>
        ) : indicatorError ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {indicatorError}
          </p>
        ) : matchedIndicators.length === 0 ? (
          <p className="text-sm text-gray-500">
            No indicators were identified in this dataset.
          </p>
        ) : (
          <div className="space-y-3">
            {matchedIndicators.map((item, index) => (
              <div
                key={`${item.indicator}-${index}`}
                className="flex flex-col gap-2 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {item.indicator}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.indicatorKey || "No indicator key provided"}
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    item.status === "existing"
                      ? "bg-green-50 text-[#1F7A3F]"
                      : item.status === "wrong-sector"
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {item.status === "existing"
                    ? "Approved indicator"
                    : item.status === "wrong-sector"
                      ? `Wrong sector — ${item.approvedMatch?.sector}`
                      : "New — needs review"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        {loading ? (
          <p className="py-12 text-center text-sm text-gray-500">
            Reading dataset...
          </p>
        ) : error ? (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            No preview rows available.
          </p>
        ) : (
          <div className="w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-137.5 text-sm">
              <thead>
                <tr className="border-b border-gray-300 text-left text-gray-500">
                  <th className="px-3 py-4 font-semibold">State</th>
                  <th className="px-3 py-4 font-semibold">Indicator</th>
                  <th className="px-3 py-4 font-semibold">Indicator Key</th>
                  <th className="px-3 py-4 text-right font-semibold">Value</th>
                  <th className="px-3 py-4 text-right font-semibold">Year</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr
                    key={index}
                    className="border-b border-gray-200 last:border-0"
                  >
                    <td className="px-3 py-5 text-gray-800">
                      {row.state || "—"}
                    </td>
                    <td className="px-3 py-5 text-gray-800">
                      {row.indicator || "—"}
                    </td>
                    <td className="px-3 py-5 text-gray-800">
                      {row.indicatorKey || "—"}
                    </td>
                    <td className="px-3 py-5 text-right text-gray-800">
                      {row.value === "" ? "—" : String(row.value)}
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

        {/* Selected file */}
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-3 transition hover:border-[#1F7A3F] hover:bg-green-100 sm:flex-nowrap sm:p-4"
          title="Click to open the uploaded file"
        >
          <FileSpreadsheet className="h-9 w-9 shrink-0 text-[#1F7A3F]" />

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0B3C5D]">
              {file.name}
            </p>
            <p className="text-xs text-gray-500">
              {file.size < 1024 * 1024
                ? `${(file.size / 1024).toFixed(1)} KB`
                : `${(file.size / (1024 * 1024)).toFixed(2)} MB`}
            </p>
          </div>

          <span className="ml-auto shrink-0 text-xs font-semibold text-[#1F7A3F]">
            Click to view
          </span>
        </a>

        

      {/* Navigation */}
      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() =>
            navigate("/admin-preview/upload/metadata", {
              state: {
                file,
                metadata,
              },
            })
          }
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#1F7A3F] text-[#1F7A3F] transition hover:bg-green-50"
          aria-label="Back to metadata"
        >
          <ArrowLeft size={20} />
        </button>

        <button
          type="button"
          disabled={
            loading ||
            !!error ||
            rows.length === 0 ||
            previewLoading ||
            !!previewError ||
            indicatorLoading
          }
          onClick={handleContinue}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F7A3F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#176332] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
        >
          Continue
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Custom Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <h2
              id="modal-title"
              className="text-lg font-bold text-[#0B3C5D]"
            >
              {modal.title}
            </h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-600">
              {modal.message}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              {modal.type === "confirm" && (
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 w-full sm:w-auto"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={
                  modal.type === "confirm"
                    ? handleModalConfirm
                    : closeModal
                }
                className="rounded-full bg-[#1F7A3F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#176332] w-full sm:w-auto"
              >
                {modal.type === "confirm" ? "Continue" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDatasetPreview;
