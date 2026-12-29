import { useEffect, useState, type FormEvent } from "react";
import { Building2, Loader2, Plus, Users } from "lucide-react";
import { api, extractApiError } from "../api/client";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addOrg } from "../store/orgSlice";
import type { OrgMember, OrganizationSummary } from "../types/api";

export default function Settings() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { orgs, activeOrgId } = useAppSelector((s) => s.org);
  const activeOrg = orgs.find((o) => o.id === activeOrgId);

  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrgId) return;
    let active = true;
    setLoadingMembers(true);

    api
      .get<{ members: OrgMember[] }>(`/api/orgs/${activeOrgId}/members`)
      .then((res) => {
        if (!active) return;
        setMembers(res.data.members);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err).message);
      })
      .finally(() => {
        if (active) setLoadingMembers(false);
      });

    return () => {
      active = false;
    };
  }, [activeOrgId]);

  async function handleCreateOrg(e: FormEvent) {
    e.preventDefault();
    if (!orgName.trim()) return;
    setCreatingOrg(true);
    setError(null);
    setSuccess(null);

    try {
      const payload: { name: string; slug?: string } = {
        name: orgName.trim(),
      };
      if (orgSlug.trim()) payload.slug = orgSlug.trim().toLowerCase();

      const res = await api.post<{ organization: OrganizationSummary }>(
        "/api/orgs",
        payload,
      );
      dispatch(addOrg(res.data.organization));
      setOrgName("");
      setOrgSlug("");
      setSuccess(`Workspace "${res.data.organization.name}" created and selected.`);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setCreatingOrg(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-8 py-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#FF9F63]">
          Account &amp; Workspace
        </p>
        <h1 className="font-display mt-1 text-4xl text-slate-900">Settings</h1>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-[#FF9F63]/40 bg-[#FFF4EC] px-4 py-3 text-sm text-slate-800">
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-2xl text-slate-900">Your Profile</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Name
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {user?.name}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Email
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {user?.email}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#FF9F63]" />
          <h2 className="font-display text-2xl text-slate-900">
            Members of {activeOrg?.name ?? "Workspace"}
          </h2>
        </div>

        {loadingMembers ? (
          <div className="py-8 text-center">
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#63CFFF]" />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                <span className="rounded-full bg-[#EEFAFF] px-3 py-0.5 text-xs font-semibold capitalize text-[#0B6B94]">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[#FF9F63]" />
          <h2 className="font-display text-2xl text-slate-900">
            Create New Organization
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Organizations isolate workflows, executions, and encrypted credentials.
        </p>

        <form
          onSubmit={handleCreateOrg}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Organization Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Acme Engineering"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Slug (optional)
            </label>
            <input
              type="text"
              value={orgSlug}
              onChange={(e) => setOrgSlug(e.target.value)}
              placeholder="acme-eng"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={creatingOrg}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
            >
              {creatingOrg ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Create workspace
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
