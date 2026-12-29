import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { store } from "../store";
import { clearAuth, setCredentials } from "../store/authSlice";
import { clearOrgs } from "../store/orgSlice";
import type { NormalizedApiError, UserProfile } from "../types/api";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.request.use((config) => {
  const state = store.getState();
  const token = state.auth.accessToken;
  const activeOrgId = state.org.activeOrgId;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (activeOrgId && !config.headers["x-org-id"]) {
    config.headers["x-org-id"] = activeOrgId;
  }

  return config;
});

let refreshPromise: Promise<string> | null = null;

async function runSingleFlightRefresh(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ accessToken: string; user: UserProfile }>(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        { withCredentials: true },
      )
      .then((res) => {
        store.dispatch(
          setCredentials({
            accessToken: res.data.accessToken,
            user: res.data.user,
          }),
        );
        return res.data.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<NormalizedApiError>) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    const isAuthBypassRoute =
      url.includes("/api/auth/refresh") ||
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/register");

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthBypassRoute
    ) {
      originalRequest._retry = true;
      try {
        const freshToken = await runSingleFlightRefresh();
        originalRequest.headers.Authorization = `Bearer ${freshToken}`;
        return api(originalRequest);
      } catch {
        store.dispatch(clearAuth());
        store.dispatch(clearOrgs());
      }
    }

    return Promise.reject(error);
  },
);

export function extractApiError(err: unknown): {
  message: string;
  code?: string;
  fieldErrors: Record<string, string>;
} {
  const fallback = {
    message: "Something went wrong. Please try again.",
    fieldErrors: {} as Record<string, string>,
  };

  if (!axios.isAxiosError<NormalizedApiError>(err)) {
    if (err instanceof Error) {
      return { ...fallback, message: err.message };
    }
    return fallback;
  }

  const data = err.response?.data;
  const fieldErrors: Record<string, string> = {};

  if (Array.isArray(data?.details)) {
    for (const item of data.details) {
      if (item.field) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return {
    message: data?.message || err.message || fallback.message,
    code: data?.code,
    fieldErrors,
  };
}
