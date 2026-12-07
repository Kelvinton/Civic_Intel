
import { apiRequest, getAnalyticsConflicts, getPublishQueue } from "../api/api.js";

export async function searchAdmin(query) {
  const searchTerm = query.trim().toLowerCase();

  if (!searchTerm) return [];

    const [datasetsResponse, conflictsResponse, publishResponse, mediaResponse] =
    await Promise.all([
      apiRequest("/datasets?limit=50&offset=0"),
      getAnalyticsConflicts({ state: "all", limit: 50, offset: 0 }),
      getPublishQueue({ limit: 50, offset: 0 }),
      apiRequest("/media?limit=50&offset=0"),
    ]);

    const datasets = Array.isArray(datasetsResponse)
    ? datasetsResponse
    : datasetsResponse?.items || [];

    const conflicts = Array.isArray(conflictsResponse)
        ? conflictsResponse
        : conflictsResponse?.items || [];

    const publications = Array.isArray(publishResponse)
        ? publishResponse
        : publishResponse?.items || [];

    const media = Array.isArray(mediaResponse)
        ? mediaResponse
        : mediaResponse?.items || [];

    const datasetResults = datasets
    .filter((dataset) =>
      [
        dataset.title,
        dataset.publisher,
        dataset.dataset_name,
        dataset.geography,
        dataset.vintage,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(searchTerm))
    )
    .map((dataset) => ({
      id: dataset.id,
      title: dataset.title || dataset.dataset_name || "Untitled dataset",
      category: "Dataset",
      description: dataset.publisher || "Dataset record",
      path: "/admin-preview/data",
    }));

    const conflictResults = conflicts
    .filter((conflict) =>
      [
        conflict.title,
        conflict.publisher,
        conflict.dataset_name,
        conflict.state,
        conflict.indicator,
        conflict.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(searchTerm))
    )
    .map((conflict) => ({
      id: conflict.id || conflict.dataset_id,
      title:
        conflict.title ||
        conflict.dataset_name ||
        conflict.indicator ||
        "Untitled conflict",
      category: "Conflict",
      description: [
        conflict.state,
        conflict.publisher,
        conflict.status,
      ]
        .filter(Boolean)
        .join(" · ") || "Conflict record",
      path: "/admin/conflicts",
    }));

    const publicationResults = publications
    .filter((dataset) =>
      [
        dataset.title,
        dataset.publisher,
        dataset.dataset_name,
        dataset.status,
        dataset.vintage,
        ...(dataset.published_to || []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(searchTerm))
    )
    .map((dataset) => ({
      id: dataset.id,
      title: dataset.title || dataset.dataset_name || "Untitled publication",
      category: "Publication",
      description: dataset.status || "Publication record",
      path: "/admin/publishing",
    }));

    const mediaResults = media
    .filter((item) =>
      [
        item.title,
        item.category,
        item.source,
        item.description,
        item.content,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(searchTerm))
    )
    .map((item) => ({
      id: item.id,
      title: item.title || "Untitled media",
      category: "Media",
      description: item.category || item.source || "Media record",
      path: "/admin/content",
    }));

    return [
        ...datasetResults,
        ...conflictResults,
        ...publicationResults,
        ...mediaResults,
    ].slice(0, 20);

}