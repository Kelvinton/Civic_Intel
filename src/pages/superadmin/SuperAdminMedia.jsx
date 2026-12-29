
import { useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";
import {
  Newspaper,
  CheckCircle2,
  EyeOff,
  Star,
} from "lucide-react";



function SuperAdminMedia() {
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const [activityRange, setActivityRange] = useState("30");

  const [selectedPublication, setSelectedPublication] = useState(null);

  useEffect(() => {
    const fetchPublications = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await apiRequest("/media?limit=50&offset=0");

      setPublications(response.items || []);
      } catch (err) {
              console.error("Failed to fetch publications:", err);
              setError("Unable to load publications. Please try again.");
      } finally {
        setLoading(false);
      }
    };

      fetchPublications();
  }, [refreshKey]);

  const categories = [
      "all",
      ...new Set(
          publications
              .map((item) => item.category)
              .filter(Boolean)
      ),
  ];
  const filteredPublications = publications.filter((item) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
          item.title?.toLowerCase().includes(search) ||
          item.source?.toLowerCase().includes(search);

      const matchesCategory =
          selectedCategory === "all" ||
          item.category === selectedCategory;

      return matchesSearch && matchesCategory;
  });

  const totalPublications = publications.length;

  const publishedCount = publications.filter(
    (item) => item.published_on
  ).length;

  const unpublishedCount = totalPublications - publishedCount;

  const featuredCount = publications.filter(
    (item) => item.featured === true
  ).length;
  const nonFeaturedCount = totalPublications - featuredCount;

  const categoryStats = publications.reduce((stats, item) => {
      const category = item.category || "Uncategorized";

      stats[category] = (stats[category] || 0) + 1;

      return stats;
  }, {});

  const recentPublications = [...publications]
    .filter((item) => item.published_on)
    .sort(
        (a, b) =>
            new Date(b.published_on) - new Date(a.published_on)
    )
    .slice(0, 5);

  const recentPublicationCount = publications.filter((item) => {
    if (!item.published_on) return false;

    if (activityRange === "all") return true;

    const publishedDate = new Date(item.published_on);
    const days = Number(activityRange);

    const rangeStart = new Date();
    rangeStart.setDate(rangeStart.getDate() - days);

    return publishedDate >= rangeStart && publishedDate <= new Date();
  }).length;

  // Move overviewCards here
  const overviewCards = [
    {
      title: "Total Publications",
      value: loading ? "..." : totalPublications.toString(),
      description: "All platform publications",
      icon: Newspaper,
    },
    {
      title: "Published",
      value: loading ? "..." : publishedCount.toString(),
      description: "Currently available content",
      icon: CheckCircle2,
    },
    {
      title: "Unpublished",
      value: loading ? "..." : unpublishedCount.toString(),
      description: "Content not currently published",
      icon: EyeOff,
    },
    {
      title: "Featured",
      value: loading ? "..." : featuredCount.toString(),
      description: "Highlighted publications",
      icon: Star,
    },
  ];


    return (
      <div className="space-y-8">
        {/* Page heading */}
        <div>
            <h1 className="text-2xl font-bold text-[#0B3C5D]">
            Media & Publications
            </h1>

            <p className="mt-2 text-sm text-gray-500">
            Monitor and oversee publications across the CivicIntel platform.
            </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Overview cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((card) => {
            const Icon = card.icon;

            return (
                <div
                key={card.title}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-500">
                    {card.title}
                    </p>

                    <div className="rounded-lg bg-[#0B3C5D]/10 p-2">
                    <Icon size={20} className="text-[#0B3C5D]" />
                    </div>
                </div>

                <h2 className="mt-4 text-3xl font-bold text-[#0B3C5D]">
                    {card.value}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                    {card.description}
                </p>
                </div>
            );
          })}
        </div>
        
        {/* Publication Analytics */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

            {/* Category Analytics */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Publications by Category
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Distribution of publications across content categories.
                </p>

                <div className="mt-6 space-y-5">
                    {Object.entries(categoryStats).map(([category, count]) => (
                        <div key={category}>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-sm font-medium capitalize text-gray-700">
                                    {category}
                                </span>

                                <span className="text-sm font-semibold text-[#0B3C5D]">
                                    {count}
                                </span>
                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                                <div
                                    className="h-full rounded-full bg-[#0B3C5D] transition-all"
                                    style={{
                                        width: `${totalPublications ? (count / totalPublications) * 100 : 0}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}

                    {!loading && totalPublications === 0 && (
                        <p className="text-sm text-gray-500">
                            No publication data available yet.
                        </p>
                    )}
                </div>
            </div>

            {/* Featured Content Analytics */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                    Featured Publications
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Comparison of featured and non-featured content.
                </p>

                <div className="mt-6 space-y-5">

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">
                                Featured
                            </span>

                            <span className="text-sm font-semibold text-[#0B3C5D]">
                                {featuredCount}
                            </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                            <div
                                className="h-full rounded-full bg-[#1F7A3F] transition-all"
                                style={{
                                    width: `${totalPublications ? (featuredCount / totalPublications) * 100 : 0}%`,
                                }}
                            />
                        </div>
                    </div>

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">
                                Not Featured
                            </span>

                            <span className="text-sm font-semibold text-[#0B3C5D]">
                                {nonFeaturedCount}
                            </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                            <div
                                className="h-full rounded-full bg-gray-400 transition-all"
                                style={{
                                    width: `${totalPublications ? (nonFeaturedCount / totalPublications) * 100 : 0}%`,
                                }}
                            />
                        </div>
                    </div>

                    {!loading && totalPublications === 0 && (
                        <p className="text-sm text-gray-500">
                            No publication data available yet.
                        </p>
                    )}

                    <div className="border-t border-gray-100 pt-4">
                        <p className="text-sm text-gray-500">
                            Total publications
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[#0B3C5D]">
                            {loading ? "..." : totalPublications}
                        </p>
                    </div>

                </div>
            </div>

        </div>

        {/* Recent Publication Activity */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Publications in the Selected Period
              </p>

              <h2 className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                {recentPublicationCount}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Showing publications within the selected date range.
              </p>
            </div>
            <div className="flex w-full justify-start sm:mb-4 sm:w-auto sm:justify-end">
              <select
                value={activityRange}
                onChange={(e) => setActivityRange(e.target.value)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#0B3C5D]"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="all">All time</option>
              </select>
            </div>

            <div className="rounded-full bg-blue-50 p-3">
              <Newspaper className="h-6 w-6 text-[#0B3C5D]" />
            </div>
          </div>
        </div>


        {/* Recently Published */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
                Recently Published
            </h2>

            <p className="mt-1 text-sm text-gray-500">
                The five most recently published publications on CivicIntel.
            </p>

            <div className="mt-5 divide-y divide-gray-100">
                {recentPublications.map((item) => (
                    <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                    >
                        <div>
                            <h3 className="wrap-break-word text-sm font-semibold text-[#0B3C5D]">
                                {item.title}
                            </h3>

                            <p className="mt-1 text-xs capitalize text-gray-500">
                                {item.category} · {item.source || "Unknown source"}
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="text-xs text-gray-500">
                                {new Date(item.published_on).toLocaleDateString("en-NG", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                })}
                            </span>

                            <button
                                onClick={() => setSelectedPublication(item)}
                                className="text-xs font-semibold text-[#0B3C5D] hover:underline"
                            >
                                View Details
                            </button>
                        </div>
                    </div>
                ))}

                {!loading && recentPublications.length === 0 && (
                    <p className="py-6 text-center text-sm text-gray-500">
                        No published content available yet.
                    </p>
                )}
            </div>
        </div>



        {/* Publications table section */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
              <h2 className="text-lg font-semibold text-[#0B3C5D]">
                All Publications
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                View all publications available across the platform.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                    type="text"
                    placeholder="Search by title or source..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0B3C5D] sm:max-w-sm"
                />

                <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm capitalize outline-none transition focus:border-[#0B3C5D] sm:max-w-xs"
                >
                    {categories.map((category) => (
                        <option key={category} value={category}>
                            {category === "all" ? "All Categories" : category}
                        </option>
                    ))}
                </select>

                <button
                    onClick={() => setRefreshKey((prev) => prev + 1)}
                    disabled={loading}
                    className="w-full rounded-lg bg-[#0B3C5D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#092f49] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>
              <p className="mt-4 text-sm text-gray-500">
                Showing{" "}
                <span className="font-semibold text-[#0B3C5D]">
                    {filteredPublications.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[#0B3C5D]">
                    {totalPublications}
                </span>{" "}
                publications
            </p>
          </div>

          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Title</th>
                  <th className="px-5 py-4 font-semibold">Category</th>
                  <th className="px-5 py-4 font-semibold">Source</th>
                  <th className="px-5 py-4 font-semibold">Published Date</th>
                  <th className="px-5 py-4 font-semibold">Featured</th>
                  <th className="px-5 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                    <tr>
                        <td colSpan="6" className="px-5 py-8 text-center text-sm text-gray-500">
                            Loading publications...
                        </td>
                    </tr>
                ) : filteredPublications.length === 0 ? (
                    <tr>
                        <td colSpan="6" className="px-5 py-8 text-center text-sm text-gray-500">
                            {searchTerm ? "No matching publications found." : "No publications found."}
                        </td>
                    </tr>
                ) : (
                    filteredPublications.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                            <td className="max-w-xs px-5 py-4 text-sm font-medium leading-6 text-[#0B3C5D]">
                                {item.title}
                            </td>

                            <td className="px-5 py-4 text-sm capitalize text-gray-600">
                                {item.category}
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                                {item.source || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600">
                                {item.published_on
                                    ? new Date(item.published_on).toLocaleDateString("en-NG", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                    })
                                    : "—"}
                            </td>

                            <td className="px-5 py-4 text-sm">
                                {item.featured ? (
                                    <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">
                                        Featured
                                    </span>
                                ) : (
                                    <span className="text-gray-400">—</span>
                                )}
                            </td>

                            <td className="px-5 py-4 text-sm">
                              <button
                                  onClick={() => setSelectedPublication(item)}
                                  className="font-medium text-[#0B3C5D] transition hover:underline"
                              >
                                  View Details
                              </button>
                          </td>
                        </tr>
                    ))
                )}
            </tbody>
            </table>
          </div>
        </div>

        {selectedPublication && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <h2 className="text-xl font-bold text-[#0B3C5D]">
                            Publication Details
                        </h2>

                        <button
                            onClick={() => setSelectedPublication(null)}
                            className="text-gray-500 transition hover:text-gray-800"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="mt-6 space-y-4">
                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Title
                            </p>
                            <p className="mt-1 font-semibold text-gray-800">
                                {selectedPublication.title}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Description
                            </p>
                            <p className="mt-1 text-sm leading-6 text-gray-600">
                                {selectedPublication.description || "No description available."}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Category
                            </p>
                            <p className="mt-1 text-sm capitalize text-gray-700">
                                {selectedPublication.category || "—"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Source
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedPublication.source || "—"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Published Date
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedPublication.published_on
                                    ? new Date(selectedPublication.published_on).toLocaleDateString("en-NG", {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                    })
                                    : "—"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase text-gray-400">
                                Featured Status
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedPublication.featured ? "Featured" : "Not Featured"}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => setSelectedPublication(null)}
                        className="mt-6 w-full rounded-lg bg-[#0B3C5D] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#092f49]"
                    >
                        Close
                    </button>
                </div>
            </div>
        )}

      </div>
    );
}

export default SuperAdminMedia;
