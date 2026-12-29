import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import { api, extractApiError } from "../api/client";
import type { ExecutionItem } from "../types/api";

export default function ExecutionDetail() {
  const { id } = useParams<{ id: string }>();

  const [execution, setExecution] = useState<ExecutionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openStep, setOpenStep] = useState<number | null>(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    api
      .get<{ data: ExecutionItem }>(`/api/executions/${id}`)
      .then((res) => {
        if (!active) return;
        setExecution(res.data.data);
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
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-28">
        <Loader2 className="h-6 w-6 animate-spin text-[#63CFFF]" />
      </div>
    );
  }

  if (error || !execution) {
    return (
      <div className="mx-auto max-w-4xl px-8 py-8">
        <p className="text-sm text-red-600">{error || "Execution not found."}</p>
        <Link to="/executions" className="mt-3 inline-block text-sm underline">
          Back to executions
        </Link>
      </div>
    );
  }

  const logs = execution.nodeLogs ?? [];

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <Link
        to="/executions"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to executions
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-4xl text-slate-900">
            Execution Trace
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-500">
            ID: {execution._id} • Workflow:{" "}
            <Link
              to={`/workflows/${execution.workflowId}`}
              className="text-[#0B6B94] underline"
            >
              {execution.workflowId}
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
            {execution.durationMs !== undefined ? `${execution.durationMs} ms` : "—"}
          </span>
          {execution.status === "success" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Success
            </span>
          ) : execution.status === "failed" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
              <XCircle className="h-4 w-4" />
              Failed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4EC] px-3 py-1 text-xs font-semibold text-[#C96426]">
              <Clock className="h-4 w-4" />
              Running
            </span>
          )}
        </div>
      </div>

      {execution.error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="font-semibold">Error: </span>
          {execution.error}
        </div>
      )}

      <section className="mt-6">
        <h2 className="font-display text-2xl text-slate-900">
          Trigger Payload
        </h2>
        <pre className="mt-2 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-700">
          {JSON.stringify(execution.triggerPayload ?? {}, null, 2)}
        </pre>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl text-slate-900">
          Node Execution Logs ({logs.length})
        </h2>

        <div className="mt-3 space-y-3">
          {logs.map((log, idx) => {
            const isOpen = openStep === idx;
            return (
              <div
                key={`${log.nodeId}-${idx}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenStep(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                    {log.status === "success" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {log.nodeId}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-[#FF9F63]">
                        {log.nodeType}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {log.durationMs} ms
                  </span>
                </button>

                {isOpen && (
                  <div className="grid gap-4 border-t border-slate-100 bg-slate-50/50 p-5 md:grid-cols-2">
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Resolved Input
                      </p>
                      <pre className="max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-700">
                        {JSON.stringify(log.input ?? {}, null, 2)}
                      </pre>
                    </div>

                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Output
                      </p>
                      <pre className="max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-700">
                        {JSON.stringify(log.output ?? null, null, 2)}
                      </pre>
                    </div>

                    {log.error && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 md:col-span-2">
                        <span className="font-semibold">Node Error: </span>
                        {log.error}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
