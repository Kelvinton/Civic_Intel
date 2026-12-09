
import { apiRequest } from "./api.js";

export function getSourceConflicts({
  status,
  indicator,
  state,
  year,
  dataset_id,
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();

  if (status && status !== "all") {
    params.set("status", status);
  }

  if (indicator) params.set("indicator", indicator);
  if (state) params.set("state", state);

  if (year !== undefined && year !== null && year !== "") {
    params.set("year", String(year));
  }

  if (dataset_id) params.set("dataset_id", dataset_id);

  params.set("limit", String(limit));
  params.set("offset", String(offset));

  return apiRequest(
    `/source-conflicts?${params.toString()}`,
    { signal }
  );
}

export function flagSourceConflict(payload) {
  return apiRequest("/source-conflicts/flag", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resolveSourceConflict(payload) {
  return apiRequest("/source-conflicts/resolve", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function reopenSourceConflict(payload) {
  return apiRequest("/source-conflicts/reopen", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
