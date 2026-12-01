const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const SESSION_KEY = "amherst-pulse-session";
const SESSION_EXPIRED_EVENT = "amherst-pulse:session-expired";
let refreshInFlight = null;

export function getStoredSession() {
  try {
    const value = sessionStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function storeSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function expireSession() {
  clearSession();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }

  const response = await fetch(`${API_BASE_URL.replace(/\/$/, "")}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error?.message ?? "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function signIn(username, password) {
  const session = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return storeSession(session);
}

export async function signUp(username, password) {
  const session = await request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return storeSession(session);
}

function refreshSession() {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = renewSession().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function renewSession() {
  const current = getStoredSession();
  if (!current?.refresh_token) return null;

  try {
    const renewed = await request("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: current.refresh_token }),
    });
    return storeSession(renewed);
  } catch (error) {
    // A rejected refresh token means the session has ended. Network and server
    // errors leave the stored session intact so a temporary outage does not log
    // the user out.
    if (error?.status === 401) {
      expireSession();
      return null;
    }
    throw error;
  }
}

export async function restoreSession() {
  const current = getStoredSession();
  if (!current) return null;
  if (current.expires_at && current.expires_at * 1000 > Date.now()) return current;
  try {
    return await refreshSession();
  } catch {
    return current;
  }
}

export async function signOut() {
  const current = getStoredSession();
  try {
    if (current?.access_token) {
      await request("/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${current.access_token}` },
      });
    }
  } finally {
    clearSession();
  }
}

export async function apiFetch(path, options = {}) {
  const current = getStoredSession();
  const send = (session) => request(path, {
    ...options,
    headers: {
      ...options.headers,
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
    },
  });

  try {
    return await send(current);
  } catch (error) {
    if (!current || error.status !== 401) {
      throw error;
    }

    const renewed = await refreshSession();
    if (!renewed) throw error;
    return send(renewed);
  }
}

export function onSessionExpired(callback) {
  window.addEventListener(SESSION_EXPIRED_EVENT, callback);
  return () => window.removeEventListener(SESSION_EXPIRED_EVENT, callback);
}
