// src/services/axiosClient.ts
import axios from "axios";

/**
 * Central axios client.
 *
 * Behaviors:
 * - uses VITE_API_URL or fallback to http://localhost:4000/api
 * - stores token in localStorage and optionally sets x-dev-user for dev mode
 * - request interceptor ensures latest token is attached (case-insensitive)
 * - response interceptor logs 401/403 and selectively clears token if server message indicates token problems
 */

const API_URL =
  (import.meta.env.VITE_API_URL as string) || "http://localhost:4000/api";

const client = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Set / clear auth token programmatically.
 * Also persist to localStorage so page reload keeps it.
 */
export function setAuthToken(token: string | null) {
  if (token) {
    client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    try {
      localStorage.setItem("accessToken", token);
    } catch (e) {
      /* ignore */
    }
    // remove dev header if present
    try {
      delete client.defaults.headers.common["x-dev-user"];
    } catch (e) {}
    console.info(
      "[axiosClient] setAuthToken -> token set (masked)",
      `${token.slice(0, 6)}...${token.slice(-6)}`
    );
  } else {
    try {
      delete client.defaults.headers.common["Authorization"];
    } catch (e) {}
    try {
      localStorage.removeItem("accessToken");
    } catch (e) {}
    // restore x-dev-user in dev mode if available
    try {
      const devUserFromStorage = localStorage.getItem("devUser");
      const devUserEnv = (import.meta.env.VITE_DEV_USER as string) || undefined;
      const devUser = devUserFromStorage || devUserEnv || null;
      if (devUser && import.meta.env.MODE !== "production") {
        client.defaults.headers.common["x-dev-user"] = devUser;
        console.info(
          "[axiosClient] setAuthToken(null) -> restored x-dev-user for dev mode"
        );
      } else {
        try {
          delete client.defaults.headers.common["x-dev-user"];
        } catch (e) {}
      }
    } catch (e) {}
    console.info("[axiosClient] setAuthToken(null) -> token removed");
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem("accessToken");
  } catch (e) {
    return null;
  }
}

/**
 * Init: read persisted token and/or dev user
 */
try {
  const saved = localStorage.getItem("accessToken");
  if (saved) {
    client.defaults.headers.common["Authorization"] = `Bearer ${saved}`;
    console.info(
      "[axiosClient] init -> using saved accessToken (masked)",
      `${saved.slice(0, 6)}...${saved.slice(-6)}`
    );
  } else {
    if (import.meta.env.MODE !== "production") {
      const devFromStorage = localStorage.getItem("devUser");
      const devFromEnv = (import.meta.env.VITE_DEV_USER as string) || undefined;

      if (devFromStorage) {
        client.defaults.headers.common["x-dev-user"] = devFromStorage;
        console.info(
          "[axiosClient] using x-dev-user from localStorage (dev mode)."
        );
      } else if (devFromEnv) {
        client.defaults.headers.common["x-dev-user"] = devFromEnv;
        console.info(
          "[axiosClient] using x-dev-user from VITE_DEV_USER (dev mode)."
        );
      } else {
        const fallbackDevUser = {
          id: "DEV_USER",
          role: "ADMISSIONS",
          name: "Dev Admissions",
          permissions: [
            "VIEW_CRM",
            "EDIT_CRM",
            "VIEW_LEADS",
            "EDIT_LEADS",
            "VIEW_FINANCE",
            "EDIT_FINANCE",
          ],
        };
        client.defaults.headers.common["x-dev-user"] =
          JSON.stringify(fallbackDevUser);
        console.info("[axiosClient] injected fallback x-dev-user (dev only).");
      }
    }
  }
} catch (e) {
  console.warn("[axiosClient] init failed to read localStorage", e);
}

/**
 * REQUEST interceptor - attach latest token if missing.
 * Note: some callers may already set headers; we do not overwrite them.
 */
client.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem("accessToken");
      const masked = token ? `${token.slice(0, 6)}...${token.slice(-6)}` : null;
      // debug
      // eslint-disable-next-line no-console
      console.debug(
        "[axiosClient.request] tokenPresent:",
        !!token,
        "masked:",
        masked,
        "url:",
        config.url
      );
      if (token) {
        config.headers = config.headers || {};
        // do not override if Authorization already explicitly set by caller
        if (!config.headers.Authorization && !config.headers.authorization) {
          (config.headers as any).Authorization = `Bearer ${token}`;
          // eslint-disable-next-line no-console
          console.debug(
            "[axiosClient.request] set Authorization header for",
            config.url
          );
        }
      }
    } catch (e) {
      // ignore
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * RESPONSE interceptor - handle 401/403 in a helpful way:
 * - log details
 * - if server message strongly indicates token invalid/expired/malformed -> clear token & emit event "app:unauthorized"
 * - else keep token (ambiguous 401) but log for debugging
 */
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const serverMsg = err?.response?.data?.message || err?.message || "";
    const url = err?.config?.url || "(unknown)";

    if (status === 401) {
      const msg = String(serverMsg || "").toLowerCase();
      const shouldClear =
        msg.includes("invalid token") ||
        msg.includes("token invalid") ||
        msg.includes("no token") ||
        msg.includes("malformed authorization") ||
        msg.includes("malformed") ||
        msg.includes("token expired") ||
        msg.includes("jwt") ||
        Boolean(err?.response?.data?.error);

      if (shouldClear) {
        try {
          localStorage.removeItem("accessToken");
        } catch (e) {}
        try {
          delete client.defaults.headers.common["Authorization"];
        } catch (e) {}
        console.warn(
          `[axiosClient] received 401 for ${url} — cleared accessToken. Server message:`,
          serverMsg || ""
        );
        // emit global event so app can redirect/notify
        try {
          window.dispatchEvent(
            new CustomEvent("app:unauthorized", { detail: { url, serverMsg } })
          );
        } catch (e) {}
      } else {
        // ambiguous 401: keep token but log
        console.warn(
          `[axiosClient] received 401 for ${url} — NOT clearing token (ambiguous). Server message:`,
          serverMsg || ""
        );
      }
    } else if (status === 403) {
      console.warn(
        `[axiosClient] received 403 for ${url} — permission denied.`,
        serverMsg || ""
      );
    }

    return Promise.reject(err);
  }
);

export default client;
