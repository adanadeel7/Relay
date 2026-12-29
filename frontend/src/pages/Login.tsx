import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, MailCheck } from "lucide-react";
import { api, extractApiError } from "../api/client";
import { AuthShell } from "../components/AuthShell";
import { useAppDispatch } from "../store/hooks";
import { setCredentials } from "../store/authSlice";
import { setOrgs } from "../store/orgSlice";
import type { OrganizationSummary, UserProfile } from "../types/api";

export default function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [resendState, setResendState] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setFieldErrors({});
    setResendState(null);
    setLoading(true);

    try {
      const loginRes = await api.post<{
        accessToken: string;
        user: UserProfile;
      }>("/api/auth/login", { email, password });

      dispatch(
        setCredentials({
          accessToken: loginRes.data.accessToken,
          user: loginRes.data.user,
        }),
      );

      const orgsRes = await api.get<{ organizations: OrganizationSummary[] }>(
        "/api/orgs",
      );
      dispatch(setOrgs(orgsRes.data.organizations));

      navigate("/dashboard", { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setErrorCode(parsed.code ?? null);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    setResendState(null);
    try {
      const res = await api.post<{ message: string }>(
        "/api/auth/resend-verification",
        { email },
      );
      setResendState(res.data.message);
    } catch (err) {
      setResendState(extractApiError(err).message);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your workflows and executions."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-[#C96426] hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p>{error}</p>
            {errorCode === "EMAIL_NOT_VERIFIED" && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C96426] underline"
              >
                <MailCheck className="h-3.5 w-3.5" />
                Resend verification email
              </button>
            )}
          </div>
        )}

        {resendState && (
          <div className="rounded-xl border border-[#FF9F63]/40 bg-[#FFF4EC] px-4 py-3 text-sm text-slate-800">
            {resendState}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#63CFFF] focus:ring-2 focus:ring-[#63CFFF]/25"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-slate-500 hover:text-[#C96426]"
            >
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#63CFFF] focus:ring-2 focus:ring-[#63CFFF]/25"
          />
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </button>
      </form>
    </AuthShell>
  );
}
