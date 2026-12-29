import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAppSelector } from "../store/hooks";

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#63CFFF]" />
        <p className="text-sm text-slate-500">Restoring your workspace…</p>
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { accessToken, isBootstrapping } = useAppSelector((s) => s.auth);

  if (isBootstrapping) return <FullScreenLoader />;
  if (!accessToken) return <Navigate to="/login" replace />;

  return <Outlet />;
}

export function GuestRoute() {
  const { accessToken, isBootstrapping } = useAppSelector((s) => s.auth);

  if (isBootstrapping) return <FullScreenLoader />;
  if (accessToken) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
