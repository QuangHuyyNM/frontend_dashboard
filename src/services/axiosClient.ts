// src/services/axiosClient.ts
import axios from "axios";

// ✅ Backend URL (Render)
const API_URL = "https://backend-dashboard-wxw2.onrender.com/api";

const client = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

// ✅ Set / clear token programmatically
export function setAuthToken(token: string | null) {
  if (token) {
    client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    localStorage.setItem("accessToken", token);
    console.info("[axiosClient] Token set");
  } else {
    delete client.defaults.headers.common["Authorization"];
    localStorage.removeItem("accessToken");
    console.info("[axiosClient] Token cleared");
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem("accessToken");
}

// ✅ Load token when start
const savedToken = getAuthToken();
if (savedToken) {
  client.defaults.headers.common["Authorization"] = `Bearer ${savedToken}`;
  console.info("[axiosClient] Loaded token from localStorage");
}

// ✅ Interceptors
client.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const msg = err?.response?.data?.message || err.message;
    const url = err?.config?.url;

    if (status === 401) {
      console.warn(`[axiosClient] 401 Unauthorized on ${url}:`, msg);
      localStorage.removeItem("accessToken");
      delete client.defaults.headers.common["Authorization"];
      window.dispatchEvent(
        new CustomEvent("app:unauthorized", { detail: { url, msg } })
      );
    } else if (status === 403) {
      console.warn(`[axiosClient] 403 Forbidden on ${url}:`, msg);
    }

    return Promise.reject(err);
  }
);

export default client;
