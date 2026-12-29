
export const API_BASE_URL  = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://backend-production-91cb.up.railway.app/api/v1"
).replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "civicintel_access_token";

// Retrieve the token from either browser storage location.
export function getAccessToken() {
  return (
    localStorage.getItem(ACCESS_TOKEN_KEY) ||
    sessionStorage.getItem(ACCESS_TOKEN_KEY)
  );
}

// Remove the token from both locations.
export function clearAccessToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

// Save the token according to the Remember Me choice.
export function saveAccessToken(token, remember = false) {
  clearAccessToken();

  if (remember) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  }
}

export async function apiRequest(path, options = {}) {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const token = getAccessToken();

  const headers = {
    Accept: "application/json",
    ...(!isFormData && options.body
      ? { "Content-Type": "application/json" }
      : {}),
    ...options.headers,
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
  };

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${normalizedPath}`,
      {
        ...options,
        credentials: "include",
        headers,
      }
    );
  } catch {
    throw new Error(
      "Unable to connect to Server. Check your internet connection or try again later."
    );
  }

  const contentType =
    response.headers.get("content-type") || "";

  let data = null;

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else if (response.status !== 204) {
    const text = await response.text().catch(() => "");
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    const validationErrors = Array.isArray(data?.detail)
      ? data.detail
          .map((item) => item.msg || item.message)
          .filter(Boolean)
          .join(" ")
      : null;

    const errorMessage =
      validationErrors ||
      data?.message ||
      data?.error ||
      (typeof data?.detail === "string" ? data.detail : null) ||
      `Request failed (${response.status}). Please try again.`;

    const error = new Error(errorMessage);

    // Preserve the HTTP status for authentication handling.
    error.status = response.status;

    throw error;
  }

  return data;
}

export async function healthRequest(path) {
  const token = getAccessToken();

  const API_ROOT_URL = API_BASE_URL.replace(/\/api\/v1$/, "");

  let response;

  try {
    response = await fetch(`${API_ROOT_URL}${path}`, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
    });
  } catch {
    throw new Error("Unable to connect to the server.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.detail ||
      data?.message ||
      `Health check failed (${response.status}).`
    );
  }

  return data;
}

export async function previewDatasetUpload(file) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest("/datasets/preview", {
    method: "POST",
    body: formData,
  });
}


export async function uploadDataset({
  file,
  metadata,
  lastVerified,
  columnDecisions,
  sheets,
}) {
  const formData = new FormData();
  
  formData.append("title", metadata.title);
  formData.append("publisher", metadata.publisher);
  formData.append("dataset_name", metadata.dataset_name);
  formData.append("vintage", metadata.vintage);
  formData.append("geography", metadata.geography);
  formData.append("license", metadata.license);
  formData.append("last_verified", lastVerified);
  formData.append("file", file);

  if (columnDecisions?.length) {
    formData.append(
      "column_decisions",
      JSON.stringify(columnDecisions)
    );
  }

  if (sheets?.length) {
    formData.append("sheets", JSON.stringify(sheets));
  }

  return apiRequest("/datasets", {
    method: "POST",
    body: formData,
  });
}


export async function getPublishQueue({ limit = 20, offset = 0 } = {}) {
  return apiRequest(
    `/publish-queue?limit=${limit}&offset=${offset}`
  );
}

export async function publishDataset(datasetId, targets) {
  return apiRequest(`/datasets/${datasetId}/publish`, {
    method: "POST",
    body: JSON.stringify({ targets }),
  });
}

export async function scheduleDataset(datasetId, targets, publishAt) {
  return apiRequest(`/datasets/${datasetId}/schedule`, {
    method: "POST",
    body: JSON.stringify({
      targets,
      publish_at: publishAt,
    }),
  });
}

export async function withdrawPublication(datasetId, target) {
  return apiRequest(
    `/datasets/${datasetId}/publications/${target}`,
    {
      method: "DELETE",
    }
  );
}


export async function getAnalyticsFilters() {
  return apiRequest("/analytics/filters");
}

export async function getAnalyticsConflicts({
  state = "all",
  sector,
  publisher,
  limit = 20,
  offset = 0,
} = {}) {
  const params = new URLSearchParams();

  params.set("state", state);
  params.set("limit", String(limit));
  params.set("offset", String(offset));

  if (sector) params.set("sector", sector);
  if (publisher) params.set("publisher", publisher);

  return apiRequest(`/analytics/conflicts?${params.toString()}`);
}

export async function getDatasetConflicts(datasetId) {
  return apiRequest(`/datasets/${datasetId}/conflicts`);
}

export async function updateDataset(datasetId, payload) {
  return apiRequest(`/datasets/${datasetId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function approveDataset(
  datasetId,
  acknowledgeConflicts = false
) {
  return apiRequest(`/datasets/${datasetId}/approve`, {
    method: "POST",
    body: JSON.stringify({
      acknowledge_conflicts: acknowledgeConflicts,
    }),
  });
}

export async function rejectDataset(datasetId, reason) {
  return apiRequest(`/datasets/${datasetId}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function getReportFile(reportId, inline = false) {
  const params = new URLSearchParams({
    inline: String(inline),
  });

  const token = getAccessToken();

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}/analytics/reports/${reportId}/download?${params.toString()}`,
      {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "*/*",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      }
    );
  } catch {
    throw new Error("Unable to connect to the server.");
  }

  if (!response.ok) {
    let message = "Unable to retrieve report.";

    try {
      const data = await response.json();
      message =
        data.detail?.[0]?.msg ||
        data.detail ||
        data.message ||
        message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.blob();
}


// Standalone source conflict management

export async function getSourceConflicts({
  status,
  indicator,
  state,
  year,
  dataset_id,
  limit = 20,
  offset = 0,
} = {}) {
  const params = new URLSearchParams();

  if (status) params.set("status", status);
  if (indicator) params.set("indicator", indicator);
  if (state) params.set("state", state);
  if (year !== undefined && year !== null && year !== "") {
    params.set("year", String(year));
  }
  if (dataset_id) params.set("dataset_id", dataset_id);

  params.set("limit", String(limit));
  params.set("offset", String(offset));

  return apiRequest(`/source-conflicts?${params.toString()}`);
}

export async function resolveSourceConflict(payload) {
  return apiRequest("/source-conflicts/resolve", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function flagSourceConflict(payload) {
  return apiRequest("/source-conflicts/flag", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function reopenSourceConflict(payload) {
  return apiRequest("/source-conflicts/reopen", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}


export async function setResearchedSpotlight(state, payload) {
  return apiRequest(
    `/state-spotlight/${encodeURIComponent(state)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}


export async function getAuditLog({
  limit = 50,
  offset = 0,
  actor_id,
  role,
  action,
  area,
  entity_id,
  actor,
  since,
  until,
} = {}) {
  const params = new URLSearchParams();

  params.set("limit", String(limit));
  params.set("offset", String(offset));

  if (actor_id) params.set("actor_id", actor_id);
  if (role) params.set("role", role);
  if (action) params.set("action", action);
  if (area) params.set("area", area);
  if (entity_id) params.set("entity_id", entity_id);
  if (actor) params.set("actor", actor);
  if (since) params.set("since", since);
  if (until) params.set("until", until);

  return apiRequest(`/audit-log?${params.toString()}`);
}

export async function getAuditLogOptions() {
  return apiRequest("/audit-log/options");
}


export async function exportAuditLog({
  actor_id,
  role,
  action,
  area,
  entity_id,
  actor,
  since,
  until,
} = {}) {
  const params = new URLSearchParams();

  if (actor_id) params.set("actor_id", actor_id);
  if (role) params.set("role", role);
  if (action) params.set("action", action);
  if (area) params.set("area", area);
  if (entity_id) params.set("entity_id", entity_id);
  if (actor) params.set("actor", actor);
  if (since) params.set("since", since);
  if (until) params.set("until", until);

  const token = getAccessToken();

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}/audit-log/export?${params.toString()}`,
      {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "*/*",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      }
    );
  } catch {
    throw new Error("Unable to connect to the server.");
  }

  if (!response.ok) {
    let message = "Unable to export audit log.";

    try {
      const data = await response.json();
      message =
        data.detail?.[0]?.msg ||
        data.detail ||
        data.message ||
        message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.blob();
}

// Admin notifications

export async function getNotifications({
  unread_only = false,
  limit = 20,
  offset = 0,
} = {}) {
  const params = new URLSearchParams();

  params.set("unread_only", String(unread_only));
  params.set("limit", String(limit));
  params.set("offset", String(offset));

  return apiRequest(`/notifications?${params.toString()}`);
}

export async function getUnreadNotificationCount() {
  return apiRequest("/notifications/unread-count");
}

export async function markNotificationAsRead(notificationId) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: "POST",
  });
}

export async function markAllNotificationsAsRead() {
  return apiRequest("/notifications/read-all", {
    method: "POST",
  });
}