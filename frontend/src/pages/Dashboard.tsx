import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  GitBranch,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api, extractApiError } from "../api/client";
import { useAppSelector } from "../store/hooks";
import type { PaginationMeta, WorkflowItem } from "../types/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const { orgs, activeOrgId } = useAppSelector((s) => s.org);
  const activeOrg = orgs.find((o) => o.id === activeOrgId);
  const canDelete =
    activeOrg?.role === "owner" || activeOrg?.role === "admin";

  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [activeOrgId, search, statusFilter]);

  useEffect(() => {
    if (!activeOrgId) return;
    let active = true;
    setLoading(true);
    setError(null);

    const params: Record<string, string | number> = { page, limit: 12 };
    if (search.trim()) params.search = search.trim();
    if (statusFilter === "active") params.isActive = "true";
    if (statusFilter === "inactive") params.isActive = "false";

    api
      .get<{ data: WorkflowItem[]; pagination: PaginationMeta }>(
        "/api/workflows",
        { params },
      )
      .then((res) => {
        if (!active) return;
        setWorkflows(res.data.data);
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
  }, [activeOrgId, page, search, statusFilter]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);

    try {
      const res = await api.post<{ data: WorkflowItem }>("/api/workflows", {
        name: newName.trim(),
        description: newDescription.trim(),
        isActive: false,
        nodes: [
          {
            id: "webhook_1",
            type: "webhook",
            position: { x: 120, y: 180 },
            data: { label: "Webhook Trigger" },
          },
        ],
        edges: [],
      });
      setShowCreate(false);
      setNewName("");
      setNewDescription("");
      navigate(`/workflows/${res.data.data._id}`);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(workflow: WorkflowItem) {
    try {
      const res = await api.patch<{ data: WorkflowItem }>(
        `/api/workflows/${workflow._id}`,
        { isActive: !workflow.isActive },
      );
      setWorkflows((prev) =>
        prev.map((w) => (w._id === workflow._id ? res.data.data : w)),
      );
    } catch (err) {
      setError(extractApiError(err).message);
    }
  }

  async function handleDelete(workflow: WorkflowItem) {
    if (!window.confirm(`Delete workflow "${workflow.name}"?`)) return;
    try {
      await api.delete(`/api/workflows/${workflow._id}`);
      setWorkflows((prev) => prev.filter((w) => w._id !== workflow._id));
    } catch (err) {
      setError(extractApiError(err).message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FF9F63]">
            {activeOrg?.name ?? "Workspace"}
          </p>
          <h1 className="font-display mt-1 text-4xl text-slate-900">
            Workflows
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Build, activate, and monitor automated webhook pipelines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          New workflow
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm outline-none transition focus:border-[#63CFFF] focus:ring-2 focus:ring-[#63CFFF]/25"
          />
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
          {(["all", "active", "inactive"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 capitalize transition ${
                statusFilter === tab
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab}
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
      ) : workflows.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF4EC] text-[#FF9F63]">
            <GitBranch className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-4 text-2xl text-slate-900">
            No workflows yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create your first webhook-driven workflow to get started.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            Create workflow
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workflows.map((wf) => (
              <div
                key={wf._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#63CFFF] hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/workflows/${wf._id}`}
                      className="font-display text-2xl leading-snug text-slate-900 hover:text-[#0B6B94]"
                    >
                      {wf.name}
                    </Link>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={wf.isActive}
                      onClick={() => handleToggleActive(wf)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        wf.isActive ? "bg-[#FF9F63]" : "bg-slate-200"
                      }`}
                      title={wf.isActive ? "Active" : "Inactive"}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                          wf.isActive ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                    {wf.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                      {wf.nodes.length} nodes
                    </span>
                    <span
                      className={`font-medium ${
                        wf.isActive ? "text-[#C96426]" : "text-slate-400"
                      }`}
                    >
                      {wf.isActive ? "Active" : "Draft"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(wf)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        title="Delete workflow"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <Link
                      to={`/workflows/${wf._id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#63CFFF]/20 px-2.5 py-1 font-semibold text-[#091E2C] transition hover:bg-[#63CFFF]/40"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
              <p className="text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl text-slate-900">
                New workflow
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Stripe Invoice Sync"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF] focus:ring-2 focus:ring-[#63CFFF]/25"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Description (optional)
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="What does this workflow automate?"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF] focus:ring-2 focus:ring-[#63CFFF]/25"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create &amp; open
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
