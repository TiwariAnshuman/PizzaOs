
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let accessToken = null;
let refreshPromise = null;
let authVersion = 0;

export const setAccessToken = (token) => {
  authVersion += 1;
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const clearAccessToken = () => {
  authVersion += 1;
  accessToken = null;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    const requestVersion = authVersion;

    refreshPromise = axios
      .post(
        `${API_BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          timeout: 15000,
        }
      )
      .then((response) => {
        if (requestVersion !== authVersion) {
          throw new Error("Authentication state changed");
        }

        const newToken = response.data.accessToken;

        if (!newToken) {
          throw new Error("Access token missing from refresh response");
        }

        setAccessToken(newToken);

        return newToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";

    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      // Only expire the session when the server confirms
      // that the refresh session is invalid.
      if (
        refreshError.response?.status === 401 ||
        refreshError.response?.status === 403
      ) {
        clearAccessToken();

        window.dispatchEvent(
          new Event("auth:session-expired")
        );
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;
