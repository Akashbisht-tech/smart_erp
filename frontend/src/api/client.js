// Thin fetch wrapper around the Smart ERP API.
// - Access token lives in memory only (never localStorage).
// - Refresh token is an httpOnly cookie set by the backend; on a 401 we
//   refresh once and retry the original request.

let accessToken = null;
let refreshPromise = null;
let onSessionExpired = () => {};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn;
}

export function decodeToken(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

async function parse(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

// Shared so concurrent 401s (or React StrictMode double effects) trigger one refresh.
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
        const data = await parse(res);
        if (!res.ok || !data.accessToken) {
          throw new ApiError(data.message || "Session expired", res.status, data);
        }
        accessToken = data.accessToken;
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function send(path, { method, body, form }) {
  const headers = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  return fetch(`/api${path}`, {
    method,
    headers,
    body: payload,
    credentials: "include",
  });
}

/**
 * request("/student/dashboard")
 * request("/marks/create", { method: "POST", body: {...} })
 * request("/analytics/marks", { emptyOn404: true })  -> resolves null on 404
 */
export async function request(path, { method = "GET", body, form, emptyOn404 = false } = {}) {
  let res;
  try {
    res = await send(path, { method, body, form });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }

  if (res.status === 401 && accessToken && !path.startsWith("/auth/")) {
    try {
      await refreshSession();
      res = await send(path, { method, body, form });
    } catch {
      accessToken = null;
      onSessionExpired();
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
  }

  const data = await parse(res);

  if (res.status === 404 && emptyOn404) return null;

  if (!res.ok) {
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
  put: (path, body, opts) => request(path, { ...opts, method: "PUT", body }),
  patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  upload: (path, form) => request(path, { method: "POST", form }),
};
