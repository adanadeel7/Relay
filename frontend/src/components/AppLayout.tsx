import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  KeyRound,
  LayoutGrid,
  LogOut,
  Settings,
} from "lucide-react";
import { api } from "../api/client";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { clearAuth } from "../store/authSlice";
import { clearOrgs, setActiveOrgId } from "../store/orgSlice";

const navItems = [
  { to: "/dashboard", label: "Workflows", icon: LayoutGrid },
  { to: "/executions", label: "Executions", icon: Activity },
  { to: "/credentials", label: "Credentials", icon: KeyRound },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const { orgs, activeOrgId } = useAppSelector((s) => s.org);

  const activeOrg = orgs.find((o) => o.id === activeOrgId);

  async function handleLogout() {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Clear local session regardless of server response
    }
    dispatch(clearAuth());
    dispatch(clearOrgs());
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-white text-slate-900">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-6">
          <span className="font-display text-3xl tracking-tight text-slate-900">
            Relay
          </span>
          <span className="ml-1 mt-2 inline-block h-2 w-2 rounded-full bg-[#FF9F63]" />
        </div>

        <div className="px-4 pb-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Building2 className="h-3.5 w-3.5 text-[#FF9F63]" />
            Workspace
          </label>
          <select
            value={activeOrgId ?? ""}
            onChange={(e) => dispatch(setActiveOrgId(e.target.value))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-[#63CFFF] focus:bg-white"
          >
            {orgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name} ({org.role})
              </option>
            ))}
          </select>
          {activeOrg && (
            <p className="mt-1.5 truncate px-1 text-xs text-slate-400">
              /{activeOrg.slug}
            </p>
          )}
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-[#63CFFF]/20 text-[#091E2C] shadow-[inset_3px_0_0_#FF9F63]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF9F63]/15 text-sm font-semibold text-[#C96426]">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 bg-white">
        <Outlet />
      </main>
    </div>
  );
}
