export function resolveApiBase(env = import.meta.env) {
  const raw = (env?.VITE_API_BASE_URL ?? env?.VITE_API_URL ?? "").trim();
  const normalized = raw.replace(/\/+$/, "");

  if (env?.PROD) {
    if (
      !normalized ||
      normalized === "/api" ||
      normalized.includes("127.0.0.1") ||
      normalized.includes("localhost")
    ) {
      return "";
    }
    return normalized;
  }

  return normalized === "/api" ? "" : normalized || "http://127.0.0.1:8000";
}

const API_BASE = resolveApiBase();

export const TOKEN_STORAGE_KEY = "stagepass_jwt";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function extractApiError(payload, fallback = "Something went wrong.") {
  if (!payload) {
    return fallback;
  }
  if (typeof payload.detail === "string") {
    return payload.detail;
  }
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((item) => {
        const loc = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== "body").join(".")
          : "";
        return loc ? `${loc}: ${item.msg}` : item.msg;
      })
      .join(" ");
  }
  return fallback;
}

export async function apiRequest(
  path,
  { method = "GET", body, token } = {}
) {
  const authToken = token ?? localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && authToken && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const err = new Error(
      extractApiError(data, `Request failed (${response.status})`)
    );
    err.status = response.status;
    throw err;
  }

  return data;
}

export function registerUser(payload) {
  return apiRequest("/api/auth/register", { method: "POST", body: payload });
}

export function loginUser(payload) {
  return apiRequest("/api/auth/login", { method: "POST", body: payload });
}

export function fetchCurrentUser(token) {
  return apiRequest("/api/auth/me", { token });
}

export function fetchUpcomingEvents() {
  return apiRequest("/api/events");
}

export function searchEvents(queryString) {
  const suffix = queryString ? `?${queryString}` : "";
  return apiRequest(`/api/events/search${suffix}`);
}

export function bookEvent(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: "POST",
    body: { tickets },
  });
}

export function fetchMyBookings() {
  return apiRequest("/api/bookings/me");
}

export function cancelBooking(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, { method: "POST" });
}

export function createEvent(payload) {
  return apiRequest("/api/events", { method: "POST", body: payload });
}

export function updateEvent(eventId, payload) {
  return apiRequest(`/api/events/${eventId}`, { method: "PUT", body: payload });
}

export function deleteEvent(eventId) {
  return apiRequest(`/api/events/${eventId}`, { method: "DELETE" });
}

export function addEventSeats(eventId, seats) {
  return apiRequest(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    body: { seats },
  });
}
