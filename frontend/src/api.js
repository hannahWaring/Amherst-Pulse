import { clearPreferences } from './preferences';

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
const AUTH_SESSION_KEY = "amherst-pulse-auth-session";

export function readAuthSession() {
  const serializedSession = window.sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!serializedSession) return null;

  try {
    return JSON.parse(serializedSession);
  } catch {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

export function saveAuthSession(session) {
  if (!session?.access_token || !session?.refresh_token) {
    throw new Error("The server returned an incomplete login session.");
  }
  window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession() {
  window.sessionStorage.removeItem(AUTH_SESSION_KEY);
  clearPreferences();
  window.dispatchEvent(new Event('auth-session-cleared'));
}

async function refreshAuthSession() {
  const session = readAuthSession();
  if (!session?.refresh_token) {
    clearAuthSession();
    return null;
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!response.ok) {
    clearAuthSession();
    return null;
  }

  const refreshedSession = await response.json();
  saveAuthSession(refreshedSession);
  return refreshedSession;
}

export async function apiFetch(path, options = {}) {
  const session = readAuthSession();
  if (!session?.access_token) {
    throw new Error("You must be logged in to make this request.");
  }

  const makeRequest = (accessToken) => {
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${accessToken}`);
    return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  };

  let response = await makeRequest(session.access_token);
  if (response.status !== 401) return response;

  const refreshedSession = await refreshAuthSession();
  if (!refreshedSession) {
    throw new Error("Your session expired. Please log in again.");
  }

  response = await makeRequest(refreshedSession.access_token);
  return response;
}

export async function apiJson(path, options = {}) {
  const response = await apiFetch(path, options);
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = body?.error;
    const method = options.method?.toUpperCase();
    const isPinSave =
      (method === "POST" && path === "/pins") ||
      (method === "PATCH" && /^\/pins\/[^/?]+$/.test(path));

    if (isPinSave && response.status === 400 && Array.isArray(error?.details)) {
      const details = error.details.filter(
        (detail) => typeof detail === "string" && detail.trim()
      );

      if (details.length > 0) {
        throw new Error(details.join(" "));
      }
    }

    throw new Error(error?.message || `Request failed (${response.status}).`);
  }

  return body;
}

export async function apiPublicJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error?.message || `Request failed (${response.status}).`);
  }
  return body;
}

export async function logout() {
  const session = readAuthSession();
  try {
    if (session?.access_token) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    }
  } catch {
    // Clear the browser session even if the API is unreachable during logout.
  } finally {
    clearAuthSession();
  }
}

export { API_BASE_URL };
