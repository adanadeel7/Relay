import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, Loader2, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { api, extractApiError } from "../api/client";
import { useAppSelector } from "../store/hooks";
import type { CredentialItem, CredentialType } from "../types/api";

export default function CredentialsVault() {
  const { orgs, activeOrgId } = useAppSelector((s) => s.org);
  const activeOrg = orgs.find((o) => o.id === activeOrgId);
  const canDelete =
    activeOrg?.role === "owner" || activeOrg?.role === "admin";

  const [credentials, setCredentials] = useState<CredentialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<CredentialType>("BEARER_TOKEN");
  const [token, setToken] = useState("");
  const [headerName, setHeaderName] = useState("X-API-Key");
  const [apiKey, setApiKey] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [headerValue, setHeaderValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeOrgId) return;
    let active = true;
    setLoading(true);
    setError(null);

    api
      .get<{ credentials: CredentialItem[] }>("/api/credentials")
      .then((res) => {
        if (!active) return;
        setCredentials(res.data.credentials);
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
  }, [activeOrgId]);

  function resetForm() {
    setName("");
    setType("BEARER_TOKEN");
    setToken("");
    setHeaderName("X-API-Key");
    setApiKey("");
    setUsername("");
    setPassword("");
    setHeaderValue("");
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    let data: Record<string, string>;
    if (type === "BEARER_TOKEN") {
      data = { token };
    } else if (type === "API_KEY") {
      data = { headerName: headerName || "X-API-Key", apiKey };
    } else if (type === "BASIC_AUTH") {
      data = { username, password };
    } else {
      data = { headerName, value: headerValue };
    }

    try {
      const res = await api.post<{ credential: CredentialItem }>(
        "/api/credentials",
        { name: name.trim(), type, data },
      );
      const created = res.data.credential;
      setCredentials((prev) => [
        { ...created, _id: created._id || created.id || "" },
        ...prev,
      ]);
      setShowCreate(false);
      resetForm();
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(cred: CredentialItem) {
    if (!window.confirm(`Delete credential "${cred.name}"?`)) return;
    try {
      await api.delete(`/api/credentials/${cred._id}`);
      setCredentials((prev) => prev.filter((c) => c._id !== cred._id));
    } catch (err) {
      setError(extractApiError(err).message);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FF9F63]">
            AES-256-GCM Encrypted
          </p>
          <h1 className="font-display mt-1 text-4xl text-slate-900">
            Credentials Vault
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Store API keys and tokens securely per workspace. Secret values are
            never returned after saving.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          Add credential
        </button>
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
      ) : credentials.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF4EC] text-[#FF9F63]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-4 text-2xl text-slate-900">
            No credentials yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add a Bearer token, API key, or Basic Auth credential to use inside
            HTTP nodes.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {credentials.map((cred) => (
            <div
              key={cred._id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEFAFF] text-[#0B6B94]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cred.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                    <span className="rounded-md bg-[#FFF4EC] px-2 py-0.5 font-mono text-[11px] font-medium text-[#C96426]">
                      {cred.type}
                    </span>
                    <span>
                      Added {new Date(cred.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(cred)}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  title="Delete credential"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl text-slate-900">
                Add credential
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Stripe Live API"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as CredentialType)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF]"
                >
                  <option value="BEARER_TOKEN">Bearer Token</option>
                  <option value="API_KEY">API Key</option>
                  <option value="BASIC_AUTH">Basic Auth</option>
                  <option value="CUSTOM_HEADER">Custom Header</option>
                </select>
              </div>

              {type === "BEARER_TOKEN" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Token
                  </label>
                  <input
                    type="password"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="sk_live_..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                  />
                </div>
              )}

              {type === "API_KEY" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Header Name
                    </label>
                    <input
                      type="text"
                      required
                      value={headerName}
                      onChange={(e) => setHeaderName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      API Key
                    </label>
                    <input
                      type="password"
                      required
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                </>
              )}

              {type === "BASIC_AUTH" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                </>
              )}

              {type === "CUSTOM_HEADER" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Header Name
                    </label>
                    <input
                      type="text"
                      required
                      value={headerName}
                      onChange={(e) => setHeaderName(e.target.value)}
                      placeholder="X-Custom-Auth"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Header Value
                    </label>
                    <input
                      type="password"
                      required
                      value={headerValue}
                      onChange={(e) => setHeaderValue(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Encrypt &amp; save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
