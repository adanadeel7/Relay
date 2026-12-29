import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { api, extractApiError } from "../api/client";
import { AuthShell } from "../components/AuthShell";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );
  const [message, setMessage] = useState<string>(
    token ? "Verifying your email address…" : "Missing verification token.",
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    api
      .post<{ message: string }>("/api/auth/verify-email", { token })
      .then((res) => {
        if (!active) return;
        setStatus("success");
        setMessage(res.data.message);
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(extractApiError(err).message);
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirming your Relay account."
    >
      <div className="py-4 text-center">
        {status === "loading" && (
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#63CFFF]" />
        )}
        {status === "success" && (
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
        )}
        {status === "error" && (
          <XCircle className="mx-auto h-9 w-9 text-red-500" />
        )}

        <p className="mt-4 text-sm text-slate-700">{message}</p>

        {status !== "loading" && (
          <Link
            to="/login"
            className="btn-primary mt-6 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm"
          >
            Continue to sign in
          </Link>
        )}
      </div>
    </AuthShell>
  );
}
