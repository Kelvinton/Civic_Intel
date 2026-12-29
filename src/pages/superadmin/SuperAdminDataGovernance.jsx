
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";

const PAGE_SIZE = 10;

function SuperAdminDataGovernance() {

    const isMissingMetadata = (value) => {
        if (value === null || value === undefined) {
            return true;
        }

        if (typeof value === "string") {
            const normalizedValue = value.trim().toLowerCase();

            return (
                normalizedValue === "" ||
                normalizedValue === "undefined" ||
                normalizedValue === "null"
            );
        }

        return false;
    };

    const [items, setItems] = useState([]);
    const [generatedAt, setGeneratedAt] = useState("");

    const [datasets, setDatasets] = useState([]);
    const [datasetsTotal, setDatasetsTotal] = useState(0);
    const [datasetsLoading, setDatasetsLoading] = useState(true);
    const [datasetsError, setDatasetsError] = useState("");

    const [indicators, setIndicators] = useState([]);
    const [indicatorsLoading, setIndicatorsLoading] = useState(true);
    const [indicatorsError, setIndicatorsError] = useState("");

    const [indicatorSearch, setIndicatorSearch] = useState("");
    const [indicatorSector, setIndicatorSector] = useState("all");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [publishedRecordsPage, setPublishedRecordsPage] = useState(1);
    const [indicatorRegistryPage, setIndicatorRegistryPage] = useState(1);
    const [coveragePage, setCoveragePage] = useState(1);
    const [datasetsPage, setDatasetsPage] = useState(1);

    const loadPublishedSummary = useCallback(async () => {
        try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/published/summary");

        setItems(Array.isArray(data?.items) ? data.items : []);
        setGeneratedAt(data?.generated_at || "");
        } catch (err) {
        setError(
            err.message || "Unable to load published data summary."
        );
        } finally {
        setLoading(false);
        }
    }, []);

    const loadPublishedDatasets = useCallback(async () => {
        try {
            setDatasetsLoading(true);
            setDatasetsError("");

            const limit = 100;
            const firstPage = await apiRequest(
                `/published?limit=${limit}&offset=0`
            );

            const total = Number(firstPage?.total) || 0;

            let allDatasets = Array.isArray(firstPage?.items)
                ? [...firstPage.items]
                : [];

            for (
                let offset = limit;
                offset < total;
                offset += limit
            ) {
                const page = await apiRequest(
                    `/published?limit=${limit}&offset=${offset}`
                );

                const pageItems = Array.isArray(page?.items)
                    ? page.items
                    : [];

                if (pageItems.length === 0) break;

                allDatasets = [...allDatasets, ...pageItems];
            }

            setDatasets(allDatasets);
            setDatasetsTotal(total);
        } catch (err) {
            setDatasetsError(
                err.message || "Unable to load published datasets."
            );
        } finally {
            setDatasetsLoading(false);
        }
    }, []);

    const loadIndicators = useCallback(async () => {
        try {
            setIndicatorsLoading(true);
            setIndicatorsError("");

            const data = await apiRequest("/indicators");

            setIndicators(
                Array.isArray(data) ? data : []
            );
        } catch (err) {
            setIndicatorsError(
                err.message || "Unable to load indicator registry."
            );
        } finally {
            setIndicatorsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadPublishedSummary();
            loadPublishedDatasets();
            loadIndicators();
        }, 0);

        return () => clearTimeout(timeoutId);
    }, [
        loadPublishedSummary,
        loadPublishedDatasets,
        loadIndicators,
    ]);

    const registeredIndicatorCount = indicators.length;
    const publishedRecordsTotalPages = Math.ceil(items.length / PAGE_SIZE);

    const paginatedPublishedRecords = items.slice(
        (publishedRecordsPage - 1) * PAGE_SIZE,
        publishedRecordsPage * PAGE_SIZE
    );

    const filteredIndicators = indicators.filter((indicator) => {
        const searchTerm = indicatorSearch.toLowerCase().trim();

        const matchesSearch =
            indicator.name?.toLowerCase().includes(searchTerm) ||
            indicator.key?.toLowerCase().includes(searchTerm) ||
            indicator.category?.toLowerCase().includes(searchTerm);

        const matchesSector =
            indicatorSector === "all" ||
            indicator.sector === indicatorSector;

        return matchesSearch && matchesSector;
    });

    const indicatorRegistryTotalPages = Math.ceil(
        filteredIndicators.length / PAGE_SIZE
    );

    const paginatedIndicatorRegistry = filteredIndicators.slice(
        (indicatorRegistryPage - 1) * PAGE_SIZE,
        indicatorRegistryPage * PAGE_SIZE
    );

    const indicatorUnitCount = new Set(
        indicators
            .map((indicator) => indicator.unit)
            .filter(Boolean)
    ).size;

    const missingUnitCount = indicators.filter(
        (indicator) => isMissingMetadata(indicator.unit)
    ).length;

    const healthCount = items.filter(
        (item) => item.sector === "health"
    ).length;

    const educationCount = items.filter(
        (item) => item.sector === "education"
    ).length;

    const governanceCount = items.filter(
        (item) => item.sector === "governance"
    ).length;

    const indicatorsWithCoverage = items.filter(
        (item) =>
            typeof item.based_on === "number" &&
            Number.isFinite(item.based_on) &&
            typeof item.states_total === "number" &&
            Number.isFinite(item.states_total) &&
            item.states_total > 0
    );

    const fullyCoveredIndicators = indicatorsWithCoverage.filter(
        (item) => Number(item.based_on) >= Number(item.states_total)
    ).length;

    const incompleteCoverageIndicators = indicatorsWithCoverage
        .filter(
            (item) => Number(item.based_on) < Number(item.states_total)
        )
        .map((item) => ({
            ...item,
            coveragePercentage:
                (Number(item.based_on) / Number(item.states_total)) * 100,
            missingStates:
                Number(item.states_total) - Number(item.based_on),
        }))
        .sort((a, b) => a.coveragePercentage - b.coveragePercentage);

    const coverageTotalPages = Math.ceil(
        incompleteCoverageIndicators.length / PAGE_SIZE
    );

    const paginatedCoverageIndicators = incompleteCoverageIndicators.slice(
        (coveragePage - 1) * PAGE_SIZE,
        coveragePage * PAGE_SIZE
    );
    const averageStateCoverage = indicatorsWithCoverage.length
        ? indicatorsWithCoverage.reduce(
            (total, item) =>
                total +
                (Number(item.based_on) / Number(item.states_total)) * 100,
            0
        ) / indicatorsWithCoverage.length
        : 0;

    const reportingYears = [
        ...new Set(
            items
                .map((item) => Number(item.year))
                .filter(Number.isFinite)
        ),
    ].sort((a, b) => a - b);

    

    const missingPublisherCount = datasets.filter(
        (dataset) => isMissingMetadata(dataset.publisher)
    ).length;

    const datasetsTotalPages = Math.ceil(
        datasets.length / PAGE_SIZE
    );

    const paginatedDatasets = datasets.slice(
        (datasetsPage - 1) * PAGE_SIZE,
        datasetsPage * PAGE_SIZE
    );

    const missingLicenseCount = datasets.filter(
        (dataset) => isMissingMetadata(dataset.license)
    ).length;

    const missingGeographyCount = datasets.filter(
        (dataset) => isMissingMetadata(dataset.geography)
    ).length;

    const missingVerificationCount = datasets.filter(
        (dataset) => isMissingMetadata(dataset.last_verified)
    ).length;

    const formatNumber = (value) => {
        return Number(value).toLocaleString("en-NG", {
        maximumFractionDigits: 2,
        });
    };

    const formatDate = (value) => {
        if (!value) return "—";

        return new Date(value).toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
        });
    };

    const formatDatasetDate = (value) => {
        if (!value) return "—";

        return new Date(value).toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getLiveDestinations = (dataset) => {
        return Array.isArray(dataset.live_on)
            ? dataset.live_on.length
            : 0;    
    };

    const formatMetadata = (value) => {
        if (isMissingMetadata(value)) {
            return "Not provided";
        }

        return typeof value === "string" ? value.trim() : value;
    };

    const formatYearRange = (years) => {
        if (!Array.isArray(years) || years.length === 0) {
            return "—";
        }

        const sortedYears = years
            .map(Number)
            .filter(Number.isFinite)
            .sort((a, b) => a - b);

        if (sortedYears.length === 0) {
            return "—";
        }

        if (sortedYears.length === 1) {
            return String(sortedYears[0]);
        }

        return `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}`;
    };

    return (
        <div className="min-h-screen min-w-0 bg-[#F4F7FA] p-4 sm:p-6">
            <div className="mx-auto max-w-7xl">

                {/* Page Header */}
                <div className="mb-6 sm:mb-8">
                <h1 className="text-2xl font-bold text-[#0B3C5D]">
                    Data Governance
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Oversee published data standards, provenance,
                    integrity and reporting coverage across CivicIntel.
                </p>
                </div>

                
                <>
                    {/* Published Data Overview */}
                    <section>
                        {loading ? (
                            <p className="text-sm text-gray-500">
                                Loading published data overview...
                            </p>
                        ) : error ? (
                            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
                                {error}
                                <button
                                    onClick={loadPublishedSummary}
                                    className="ml-2 font-semibold underline"
                                >
                                    Try again
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="mb-5">
                                    <h2 className="text-lg font-semibold text-[#0B3C5D]">
                                    Published Data Overview
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-500">
                                    Summary of published indicators across the platform.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">

                                    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                                        <p className="text-sm text-gray-500">
                                            Published Indicators
                                        </p>
                                        <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                                            {items.length}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                                        <p className="text-sm text-gray-500">
                                            Health Indicators
                                        </p>
                                        <p className="mt-2 text-3xl font-bold text-green-700">
                                            {healthCount}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                                        <p className="text-sm text-gray-500">
                                            Education Indicators
                                        </p>
                                        <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                                            {educationCount}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                                        <p className="text-sm text-gray-500">
                                            Governance Indicators
                                        </p>
                                        <p className="mt-2 text-3xl font-bold text-amber-600">
                                            {governanceCount}
                                        </p>
                                    </div>

                                </div>
                            </>
                        )}
                    </section>

                    {/* Published Indicator Records */}
                    <section className="mt-8 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">

                        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                                    Published Indicator Records
                                </h2>

                                <p className="mt-1 text-sm text-gray-500">
                                    Latest published figures and their reporting coverage.
                                </p>
                            </div>

                            <p className="text-xs text-gray-400">
                                Updated: {formatDate(generatedAt)}
                            </p>
                        </div>

                        {loading ? (
                            <p className="text-sm text-gray-500">
                                Loading published indicator records...
                            </p>
                        ) : error ? (
                            <p className="text-sm text-red-600">
                                Published indicator records are currently unavailable.
                            </p>
                        ) : items.length === 0 ? (
                            <p className="text-sm text-gray-500">
                                No published indicator summaries found.
                            </p>
                        ) : (
                            <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-gray-50 text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                Indicator
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Sector
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Latest Year
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Average
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Coverage
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-gray-100">
                                    {paginatedPublishedRecords.map((item) => (
                                        <tr key={item.indicator_key}>
                                        <td className="px-4 py-3 font-medium text-gray-800">
                                            {item.indicator || "—"}
                                        </td>

                                        <td className="px-4 py-3 capitalize text-gray-600">
                                            {item.sector || "—"}
                                        </td>

                                        <td className="px-4 py-3 text-gray-600">
                                            {item.year || "—"}
                                        </td>

                                        <td className="px-4 py-3 text-gray-700">
                                            {formatNumber(item.average)}
                                            <span className="ml-1 text-xs text-gray-400">
                                            {item.unit}
                                            </span>
                                        </td>

                                        <td className="px-4 py-3 text-gray-600">
                                            {item.based_on}/{item.states_total} states
                                        </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>

                                {publishedRecordsTotalPages > 1 && (() => {
                                    const startPage =
                                        Math.floor((publishedRecordsPage - 1) / 5) * 5 + 1;

                                    const visiblePages = Array.from(
                                        {
                                            length: Math.min(5, publishedRecordsTotalPages - startPage + 1),
                                        },
                                        (_, index) => startPage + index
                                    );

                                    return (
                                        <div className="mt-5 flex items-center justify-center gap-2">
                                            <button
                                                onClick={() =>
                                                    setPublishedRecordsPage(Math.max(1, startPage - 5))
                                                }
                                                disabled={startPage === 1}
                                                aria-label="Previous pages"
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                ‹
                                            </button>

                                            {visiblePages.map((page) => (
                                                <button
                                                    key={page}
                                                    onClick={() => setPublishedRecordsPage(page)}
                                                    className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                                                        publishedRecordsPage === page
                                                            ? "bg-[#0B3C5D] text-white"
                                                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                                    }`}
                                                >
                                                    {page}
                                                </button>
                                            ))}

                                            <button
                                                onClick={() =>
                                                    setPublishedRecordsPage(
                                                        Math.min(
                                                            publishedRecordsTotalPages,
                                                            startPage + 5
                                                        )
                                                    )
                                                }
                                                disabled={startPage + 5 > publishedRecordsTotalPages}
                                                aria-label="Next pages"
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                ›
                                            </button>
                                        </div>
                                    );
                                })()}
                            </div>
                            
                        )}
                        
                    </section>

                    {/* Data Standards */}
                    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-6">
                            <h2 className="text-xl font-bold text-[#0B3C5D]">
                                Data Standards
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Monitor registered indicators, their classifications, and the measurement units used across CivicIntel.
                            </p>
                        </div>

                        {indicatorsLoading ? (
                            <p className="text-sm text-slate-500"> Loading indicator registry...</p>
                            ) : indicatorsError ? (
                                <div className="rounded-lg bg-red-50 p-4">
                                    <p className="text-sm text-red-700">
                                        {indicatorsError}
                                    </p>

                                    <button
                                    type="button"
                                    onClick={loadIndicators}
                                    className="mt-3 text-sm font-semibold text-[#0B3C5D] hover:underline"
                                    >
                                    Try again
                                    </button>
                                </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                                            <p className="text-sm text-slate-500">
                                                 Registered Indicators
                                            </p>

                                            <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                                                {registeredIndicatorCount}
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                                            <p className="text-sm text-slate-500">
                                               Measurement Units
                                            </p>

                                            <p className="mt-2 text-3xl font-bold text-green-700">
                                                {indicatorUnitCount}
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                                            <p className="text-sm text-slate-500">
                                                Indicators Missing Units
                                            </p>

                                            <p className="mt-2 text-3xl font-bold text-amber-600">
                                                {missingUnitCount}
                                            </p>
                                        </div>
                                    </div>
                                    )
                                }
                            
                        {indicatorsLoading || indicatorsError ? null : indicators.length === 0 ? (
                                <p className="mt-6 text-sm text-slate-500">
                                    No registered indicators found.
                                </p>
                            ) : (
                                <div className="mt-8">
                                    <div className="mb-4">
                                        <h3 className="text-base font-semibold text-[#0B3C5D]">
                                            Indicator Registry
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Registered indicators and their measurement classifications.
                                        </p>
                                    </div>

                                    <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                                        <input
                                            type="text"
                                            value={indicatorSearch}
                                            onChange={(e) => {
                                                setIndicatorSearch(e.target.value);
                                                setIndicatorRegistryPage(1);
                                            }}
                                            placeholder="Search by indicator name, key or category..."
                                            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#0B3C5D] sm:flex-1"
                                        />

                                        <select
                                            value={indicatorSector}
                                            onChange={(e) => {
                                                setIndicatorSector(e.target.value);
                                                setIndicatorRegistryPage(1);
                                            }}
                                            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0B3C5D]"
                                        >
                                            <option value="all">All sectors</option>
                                            <option value="health">Health</option>
                                            <option value="education">Education</option>
                                            <option value="governance">Governance</option>
                                        </select>
                                    </div>

                                    {filteredIndicators.length === 0 ? (
                                        <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                                            No indicators match your search or selected sector.
                                        </p>
                                    ) : (
                                        <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                            <table className="min-w-200 w-full text-left text-sm">
                                            <thead>
                                                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                                    <th className="px-4 py-3">Indicator</th>
                                                    <th className="px-4 py-3">Indicator Key</th>
                                                    <th className="px-4 py-3">Sector</th>
                                                    <th className="px-4 py-3">Category</th>
                                                    <th className="px-4 py-3">Measurement Unit</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {paginatedIndicatorRegistry.map((indicator) => (
                                                    <tr
                                                        key={indicator.id}
                                                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                                                    >
                                                        <td className="px-4 py-4 font-medium text-slate-800">
                                                            {indicator.name || "—"}
                                                        </td>

                                                        <td className="px-4 py-4 text-xs text-slate-500">
                                                            {indicator.key || "—"}
                                                        </td>

                                                        <td className="px-4 py-4 capitalize text-slate-600">
                                                            {indicator.sector || "—"}
                                                        </td>

                                                        <td className="px-4 py-4 text-slate-600">
                                                            {indicator.category || "—"}
                                                        </td>

                                                        <td className="px-4 py-4 text-slate-600">
                                                            {indicator.unit || "Not provided"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>

                                        {indicatorRegistryTotalPages > 1 && (() => {
                                            const startPage =
                                                Math.floor((indicatorRegistryPage - 1) / 5) * 5 + 1;

                                            const visiblePages = Array.from(
                                                {
                                                    length: Math.min(5, indicatorRegistryTotalPages - startPage + 1),
                                                },
                                                (_, index) => startPage + index
                                            );

                                            return (
                                                <div className="mt-5 flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() =>
                                                            setIndicatorRegistryPage(Math.max(1, startPage - 5))
                                                        }
                                                        disabled={startPage === 1}
                                                        aria-label="Previous pages"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        ‹
                                                    </button>

                                                    {visiblePages.map((page) => (
                                                        <button
                                                            key={page}
                                                            onClick={() => setIndicatorRegistryPage(page)}
                                                            className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                                                                indicatorRegistryPage === page
                                                                    ? "bg-[#0B3C5D] text-white"
                                                                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                                            }`}
                                                        >
                                                            {page}
                                                        </button>
                                                    ))}

                                                    <button
                                                        onClick={() =>
                                                            setIndicatorRegistryPage(
                                                                Math.min(
                                                                    indicatorRegistryTotalPages,
                                                                    startPage + 5
                                                                )
                                                            )
                                                        }
                                                        disabled={startPage + 5 > indicatorRegistryTotalPages}
                                                        aria-label="Next pages"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        ›
                                                    </button>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>
                                
                                
                        )}
                        
                    </section>

                    {/* Data Integrity Overview */}
                    <section className="space-y-6 mt-8">
                        <div>
                            <h2 className="text-xl font-semibold text-[#0B3C5D]">
                                Data Integrity Overview
                            </h2>
                            {datasetsLoading && (
                                <p className="mt-3 text-sm text-gray-500">
                                    Loading dataset integrity information...
                                </p>
                            )}

                            {datasetsError && (
                                <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                    Unable to load dataset integrity information: {datasetsError}
                                    <button
                                        type="button"
                                        onClick={loadPublishedDatasets}
                                        className="ml-2 font-semibold underline"
                                    >
                                        Try again
                                    </button>
                                </div>
                            )}
                            <p className="mt-1 text-sm text-gray-500">
                                Monitor metadata completeness across published datasets.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                            {[
                                {
                                    label: "Missing Publisher",
                                    value: missingPublisherCount,
                                    description: "Datasets without publisher information",
                                },
                                {
                                    label: "Missing Licence",
                                    value: missingLicenseCount,
                                    description: "Datasets without licence information",
                                },
                                {
                                    label: "Missing Geography",
                                    value: missingGeographyCount,
                                    description: "Datasets without geographic information",
                                },
                                {
                                    label: "Missing Verification Date",
                                    value: missingVerificationCount,
                                    description: "Datasets without a verification date",
                                },
                            ].map((metric) => (
                                <div
                                    key={metric.label}
                                    className="rounded-xl border border-gray-200 bg-white p-5"
                                >
                                    <p className="text-sm font-medium text-gray-500">
                                        {metric.label}
                                    </p>

                                    <p className="mt-3 text-3xl font-semibold text-[#0B3C5D]">
                                        {datasetsLoading
                                        ? "—"
                                        : datasetsError
                                            ? "N/A"
                                            : metric.value}
                                    </p>

                                    <p className="mt-2 text-xs text-gray-500">
                                        {metric.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Geographic & Reporting Coverage */}
                    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-6">
                            <h2 className="text-xl font-bold text-[#0B3C5D]">
                                Geographic & Reporting Coverage
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Monitor state-level coverage and reporting periods across published indicators.
                            </p>
                        </div>

                        {loading ? (
                            <p className="text-sm text-slate-500">
                                Loading coverage information...
                            </p>
                        ) : error ? (
                            <p className="text-sm text-red-600">
                                Coverage information is currently unavailable.
                            </p>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                                    <div className="rounded-xl bg-slate-50 p-5">
                                        <p className="text-sm text-slate-500">
                                            Fully Covered Indicators
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-green-700">
                                            {fullyCoveredIndicators}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Indicators with data from all expected states
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-slate-50 p-5">
                                        <p className="text-sm text-slate-500">
                                            Average State Coverage
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                                            {averageStateCoverage.toFixed(1)}%
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Average across indicators with coverage data
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-slate-50 p-5">
                                        <p className="text-sm text-slate-500">
                                            Reporting Years
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-amber-600">
                                            {reportingYears.length}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Distinct years represented in published summaries
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h3 className="mb-3 text-base font-semibold text-[#0B3C5D]">
                                        Reporting Year Coverage
                                    </h3>

                                    {reportingYears.length === 0 ? (
                                        <p className="text-sm text-slate-500">
                                            No reporting years available.
                                        </p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {reportingYears.map((year) => (
                                                <span
                                                    key={year}
                                                    className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-[#0B3C5D]"
                                                >
                                                    {year}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="mt-8">
                                    <div className="mb-4">
                                        <h3 className="text-base font-semibold text-[#0B3C5D]">
                                            Indicators with Incomplete State Coverage
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Indicators ranked by their current state-level coverage.
                                        </p>
                                    </div>

                                    {indicatorsWithCoverage.length === 0 ? (
                                        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                                            No valid state coverage data is currently available.
                                        </p>
                                    ) : incompleteCoverageIndicators.length === 0 ? (
                                        <p className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
                                            All indicators with available coverage data have complete state coverage.
                                        </p>
                                    ) : (
                                        <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                            <table className="min-w-200 w-full text-left text-sm">
                                                <thead>
                                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                                        <th className="px-4 py-3">Indicator</th>
                                                        <th className="px-4 py-3">Sector</th>
                                                        <th className="px-4 py-3">States Covered</th>
                                                        <th className="px-4 py-3">Coverage</th>
                                                        <th className="px-4 py-3">Missing States</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {paginatedCoverageIndicators.map((item) => (
                                                        <tr
                                                            key={item.indicator_key}
                                                            className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                                                        >
                                                            <td className="px-4 py-4 font-medium text-slate-800">
                                                                {item.indicator || "—"}
                                                            </td>

                                                            <td className="px-4 py-4 capitalize text-slate-600">
                                                                {item.sector || "—"}
                                                            </td>

                                                            <td className="px-4 py-4 text-slate-600">
                                                                {item.based_on}/{item.states_total}
                                                            </td>

                                                            <td className="px-4 py-4">
                                                                <span className="font-semibold text-[#0B3C5D]">
                                                                    {item.coveragePercentage.toFixed(1)}%
                                                                </span>
                                                            </td>

                                                            <td className="px-4 py-4 font-medium text-amber-600">
                                                                {item.missingStates}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>

                                            {coverageTotalPages > 1 && (() => {
                                                const startPage =
                                                    Math.floor((coveragePage - 1) / 5) * 5 + 1;

                                                const visiblePages = Array.from(
                                                    {
                                                        length: Math.min(5, coverageTotalPages - startPage + 1),
                                                    },
                                                    (_, index) => startPage + index
                                                );

                                                return (
                                                    <div className="mt-5 flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() =>
                                                                setCoveragePage(Math.max(1, startPage - 5))
                                                            }
                                                            disabled={startPage === 1}
                                                            aria-label="Previous pages"
                                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            ‹
                                                        </button>

                                                        {visiblePages.map((page) => (
                                                            <button
                                                                key={page}
                                                                onClick={() => setCoveragePage(page)}
                                                                className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                                                                    coveragePage === page
                                                                        ? "bg-[#0B3C5D] text-white"
                                                                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                                                }`}
                                                            >
                                                                {page}
                                                            </button>
                                                        ))}

                                                        <button
                                                            onClick={() =>
                                                                setCoveragePage(
                                                                    Math.min(coverageTotalPages, startPage + 5)
                                                                )
                                                            }
                                                            disabled={startPage + 5 > coverageTotalPages}
                                                            aria-label="Next pages"
                                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            ›
                                                        </button>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </section>


                    {/* Source & Provenance Oversight */}
                    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-6">
                            <h2 className="text-xl font-bold text-[#0B3C5D]">
                            Source & Provenance Oversight
                            </h2>

                            <p className="mt-2 text-sm font-medium text-slate-600">
                                Showing {datasets.length} of {datasetsTotal} published datasets
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                            Review the sources, reporting periods, licences, and publication
                            destinations of datasets currently published on CivicIntel.
                            </p>
                        </div>

                        {datasetsLoading ? (
                            <p className="text-sm text-slate-500">
                            Loading published datasets...
                            </p>
                        ) : datasetsError ? (
                            <div className="rounded-lg bg-red-50 p-4">
                            <p className="text-sm text-red-700">{datasetsError}</p>

                            <button
                                type="button"
                                onClick={loadPublishedDatasets}
                                className="mt-3 text-sm font-semibold text-[#0B3C5D] hover:underline"
                            >
                                Try again
                            </button>
                            </div>
                        ) : datasets.length === 0 ? (
                            <p className="text-sm text-slate-500">
                            No published datasets found.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-slate-700">
                                        Published Dataset Records
                                    </h3>

                                    <p className="text-xs text-slate-500">
                                        Showing {Math.min(
                                            (datasetsPage - 1) * PAGE_SIZE + 1,
                                            datasets.length
                                        )}–{Math.min(
                                            datasetsPage * PAGE_SIZE,
                                            datasets.length
                                        )} of {datasets.length} datasets
                                    </p>
                                </div>

                               <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                    <table className="w-full min-w-300 table-fixed text-left">
                                        <colgroup>
                                            <col className="w-[22%]" />
                                            <col className="w-[22%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[10%]" />
                                        </colgroup>

                                        <thead className="bg-slate-50">
                                            <tr>
                                                {[
                                                    "Dataset",
                                                    "Publisher",
                                                    "Reporting Period",
                                                    "Geography",
                                                    "Licence",
                                                    "Last Verified",
                                                    "Destinations",
                                                ].map((heading) => (
                                                    <th
                                                        key={heading}
                                                        className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                                                    >
                                                        {heading}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {paginatedDatasets.map((dataset) => (
                                                <tr
                                                    key={dataset.id}
                                                    className="transition hover:bg-slate-50/70"
                                                >
                                                    {/* Dataset */}
                                                    <td className="wrap-break-word px-4 py-4">
                                                        <p className="text-sm font-semibold leading-6 text-[#0B3C5D]">
                                                            {dataset.title ||
                                                                dataset.dataset_name ||
                                                                "Untitled dataset"}
                                                        </p>

                                                        {dataset.qa_reference && (
                                                            <p className="mt-1 text-xs text-slate-400">
                                                                QA Reference: {dataset.qa_reference}
                                                            </p>
                                                        )}
                                                    </td>

                                                    {/* Publisher */}
                                                    <td className="px-4 py-4 text-sm text-slate-700 wrap-anywhere">
                                                        {dataset.publisher || "Not provided"}
                                                    </td>

                                                    {/* Reporting Period */}
                                                    <td className="px-4 py-4 text-sm text-slate-700">
                                                        {formatYearRange(dataset.years)}
                                                    </td>

                                                    {/* Geography */}
                                                    <td className="wrap-break-word px-4 py-4 text-sm text-slate-700">
                                                        {dataset.geography || "Not provided"}
                                                    </td>

                                                    {/* Licence */}
                                                    <td className="wrap-break-word px-4 py-4 text-sm text-slate-700">
                                                        {formatMetadata(dataset.license)}
                                                    </td>

                                                    {/* Last Verified */}
                                                    <td className="px-4 py-4 text-sm text-slate-700">
                                                        {formatDatasetDate(dataset.last_verified)}
                                                    </td>

                                                    {/* Destinations */}
                                                    <td className="px-4 py-4">
                                                        <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0B3C5D]">
                                                            {getLiveDestinations(dataset)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {datasetsTotalPages > 1 && (() => {
                                    const startPage =
                                        Math.floor((datasetsPage - 1) / 5) * 5 + 1;

                                    const visiblePages = Array.from(
                                        {
                                            length: Math.min(5, datasetsTotalPages - startPage + 1),
                                        },
                                        (_, index) => startPage + index
                                    );

                                    return (
                                        <div className="flex items-center justify-center gap-2 pt-2">
                                            <button
                                                onClick={() =>
                                                    setDatasetsPage(Math.max(1, startPage - 5))
                                                }
                                                disabled={startPage === 1}
                                                aria-label="Previous pages"
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                ‹
                                            </button>

                                            {visiblePages.map((page) => (
                                                <button
                                                    key={page}
                                                    onClick={() => setDatasetsPage(page)}
                                                    className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                                                        datasetsPage === page
                                                            ? "bg-[#0B3C5D] text-white"
                                                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                                    }`}
                                                >
                                                    {page}
                                                </button>
                                            ))}

                                            <button
                                                onClick={() =>
                                                    setDatasetsPage(
                                                        Math.min(datasetsTotalPages, startPage + 5)
                                                    )
                                                }
                                                disabled={startPage + 5 > datasetsTotalPages}
                                                aria-label="Next pages"
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                ›
                                            </button>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </section>
                </>
                
            </div>
        </div>
    );
}

export default SuperAdminDataGovernance;
