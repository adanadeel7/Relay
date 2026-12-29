import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import { api, extractApiError } from "../api/client";
import { useAppSelector } from "../store/hooks";
import type {
  ExecutionItem,
  ExecutionStatus,
  PaginationMeta,
} from "../types/api";

function StatusBadge({ status }: { status: ExecutionStatus }) {
  if (status === "success") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Success
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <XCircle className="h-3.5 w-3.5" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4EC] px-2.5 py-0.5 text-xs font-semibold text-[#C96426]">
      <Clock className="h-3.5 w-3.5" />
      Running
    </span>
  );
}

export default function ExecutionsList() {
  const activeOrgId = useAppSelector((s) => s.org.activeOrgId);

  const [executions, setExecutions] = useState<ExecutionItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | ExecutionStatus>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [activeOrgId, statusFilter]);

  useEffect(() => {
    if (!activeOrgId) return;
    let active = true;
    setLoading(true);
    setError(null);

    const params: Record<string, string | number> = { page, limit: 20 };
    if (statusFilter !== "all") params.status = statusFilter;

    api
      .get<{ data: ExecutionItem[]; pagination: PaginationMeta }>(
        "/api/executions",
        { params },
      )
      .then((res) => {
        if (!active) return;
        setExecutions(res.data.data);
        setPagination(res.data.pagination);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeOrgId, page, statusFilter]);

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FF9F63]">
            Observability
          </p>
          <h1 className="font-display mt-1 text-4xl text-slate-900">
            Executions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect every workflow run, timing, and node-by-node payload.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
          {(["all", "success", "failed", "running"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 capitalize transition ${
                statusFilter === st
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-[#63CFFF]" />
        </div>
      ) : executions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEFAFF] text-[#0B6B94]">
            <Activity className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-4 text-2xl text-slate-900">
            No executions recorded yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Trigger an active workflow webhook to see live run history here.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Execution ID</th>
                  <th className="px-5 py-3.5 font-semibold">Workflow ID</th>
                  <th className="px-5 py-3.5 font-semibold">Started</th>
                  <th className="px-5 py-3.5 font-semibold">Duration</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {executions.map((ex) => (
                  <tr
                    key={ex._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5">
                      <StatusBadge status={ex.status} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                      {ex._id}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      <Link
                        to={`/workflows/${ex.workflowId}`}
                        className="hover:text-[#0B6B94] hover:underline"
                      >
                        {ex.workflowId}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(ex.startedAt || ex.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                      {ex.durationMs !== undefined ? `${ex.durationMs} ms` : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/executions/${ex._id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#63CFFF]/20 px-2.5 py-1 text-xs font-semibold text-[#091E2C] hover:bg-[#63CFFF]/40"
                      >
                        Logs
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between text-sm">
              <p className="text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} runs)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
