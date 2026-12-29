import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL, api } from "./api/client";
import { useAppDispatch } from "./store/hooks";
import {
  clearAuth,
  setBootstrapping,
  setCredentials,
} from "./store/authSlice";
import { clearOrgs, setOrgs } from "./store/orgSlice";
import type { OrganizationSummary, UserProfile } from "./types/api";

import { GuestRoute, ProtectedRoute } from "./components/RouteGuards";
import { AppLayout } from "./components/AppLayout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Workflow from "./pages/Workflow";
import ExecutionsList from "./pages/ExecutionsList";
import ExecutionDetail from "./pages/ExecutionDetail";
import CredentialsVault from "./pages/CredentialsVault";
import Settings from "./pages/Settings";

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      try {
        const refreshRes = await axios.post<{
          accessToken: string;
          user: UserProfile;
        }>(`${API_BASE_URL}/api/auth/refresh`, {}, { withCredentials: true });

        if (!active) return;

        dispatch(
          setCredentials({
            accessToken: refreshRes.data.accessToken,
            user: refreshRes.data.user,
          }),
        );

        const orgsRes = await api.get<{ organizations: OrganizationSummary[] }>(
          "/api/orgs",
        );
        if (!active) return;
        dispatch(setOrgs(orgsRes.data.organizations));
      } catch {
        if (!active) return;
        dispatch(clearAuth());
        dispatch(clearOrgs());
      } finally {
        if (active) dispatch(setBootstrapping(false));
      }
    }

    bootstrapSession();

    return () => {
      active = false;
    };
  }, [dispatch]);

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route path="/auth/verify-email" element={<VerifyEmail />} />
      <Route path="/auth/reset-password" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/executions" element={<ExecutionsList />} />
          <Route path="/executions/:id" element={<ExecutionDetail />} />
          <Route path="/credentials" element={<CredentialsVault />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/workflows/:id" element={<Workflow />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
