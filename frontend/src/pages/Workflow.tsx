import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  Loader2,
  Play,
  Save,
  Sliders,
  Trash2,
  Webhook,
} from "lucide-react";
import axios from "axios";
import { API_BASE_URL, api, extractApiError } from "../api/client";
import { workflowNodeTypes } from "../components/WorkflowNodes";
import type { CredentialItem, WorkflowItem } from "../types/api";

type NodeKind = "webhook" | "set" | "if" | "http";

export default function Workflow() {
  const { id } = useParams<{ id: string }>();

  const [workflow, setWorkflow] = useState<WorkflowItem | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [credentials, setCredentials] = useState<CredentialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [testPayload, setTestPayload] = useState(
    '{\n  "orderId": "ORD-101",\n  "amount": 250\n}',
  );
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    executionId: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      api.get<{ data: WorkflowItem }>(`/api/workflows/${id}`),
      api.get<{ credentials: CredentialItem[] }>("/api/credentials"),
    ])
      .then(([wfRes, credRes]) => {
        if (!active) return;
        const wf = wfRes.data.data;
        setWorkflow(wf);
        setName(wf.name);
        setDescription(wf.description || "");
        setIsActive(wf.isActive);
        setNodes(
          wf.nodes.map((n) => ({
            id: n.id,
            type: n.type,
            position: n.position,
            data: n.data ?? {},
          })),
        );
        setEdges(
          wf.edges.map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle ?? undefined,
            targetHandle: e.targetHandle ?? undefined,
          })),
        );
        setCredentials(credRes.data.credentials);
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
  }, [id, setNodes, setEdges]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: `edge_${connection.source}_${connection.sourceHandle ?? "out"}_${connection.target}_${Date.now()}`,
          },
          eds,
        ),
      );
    },
    [setEdges],
  );

  function addNode(kind: NodeKind) {
    const count = nodes.filter((n) => n.type === kind).length + 1;
    const nodeId = `${kind}_${count}_${Math.floor(Math.random() * 100)}`;

    const defaults: Record<NodeKind, Record<string, unknown>> = {
      webhook: { label: "Webhook Trigger" },
      set: { label: "Set Values", values: { status: "processed" } },
      if: {
        label: "IF Condition",
        left: "{{webhook_1.amount}}",
        operator: "gt",
        right: 100,
      },
      http: {
        label: "HTTP Request",
        method: "POST",
        url: "https://httpbin.org/post",
        headers: {},
        body: {},
        credentialId: "",
      },
    };

    const newNode: Node = {
      id: nodeId,
      type: kind,
      position: { x: 160 + nodes.length * 60, y: 120 + (nodes.length % 4) * 70 },
      data: defaults[kind],
    };

    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(nodeId);
  }

  function updateSelectedNodeData(patch: Record<string, unknown>) {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    );
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) =>
      prev.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId,
      ),
    );
    setSelectedNodeId(null);
  }

  async function handleSave() {
    if (!id) return;
    setSaving(true);
    setError(null);
    setStatusMsg(null);

    try {
      const payload = {
        name: name.trim() || "Untitled Workflow",
        description,
        isActive,
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.type || "set",
          position: n.position,
          data: (n.data as Record<string, unknown>) ?? {},
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? null,
          targetHandle: e.targetHandle ?? null,
        })),
      };

      const res = await api.put<{ data: WorkflowItem }>(
        `/api/workflows/${id}`,
        payload,
      );
      setWorkflow(res.data.data);
      setStatusMsg("Workflow saved");
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    if (!id) return;
    const next = !isActive;
    setIsActive(next);
    try {
      await api.patch(`/api/workflows/${id}`, { isActive: next });
    } catch (err) {
      setIsActive(!next);
      setError(extractApiError(err).message);
    }
  }

  async function handleTestTrigger() {
    if (!id) return;
    setTesting(true);
    setError(null);
    setTestResult(null);

    try {
      const parsedBody = testPayload.trim() ? JSON.parse(testPayload) : {};
      const res = await axios.post<{ executionId: string; status: string }>(
        `${API_BASE_URL}/hooks/${id}`,
        parsedBody,
      );
      setTestResult(res.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setTesting(false);
    }
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const webhookUrl = id ? `${API_BASE_URL}/hooks/${id}` : "";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-[#63CFFF]" />
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="p-8">
        <p className="text-sm text-red-600">{error || "Workflow not found."}</p>
        <Link to="/dashboard" className="mt-3 inline-block text-sm underline">
          Back to workflows
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            title="Back to workflows"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="font-display rounded-lg border border-transparent px-2 py-0.5 text-2xl text-slate-900 outline-none focus:border-slate-200 focus:bg-slate-50"
          />
          {statusMsg && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {statusMsg}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-2 flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { kind: "webhook", label: "Webhook", icon: Webhook },
                { kind: "set", label: "Set", icon: Sliders },
                { kind: "if", label: "IF", icon: GitBranch },
                { kind: "http", label: "HTTP", icon: Globe },
              ] as const
            ).map(({ kind, label, icon: Icon }) => (
              <button
                key={kind}
                type="button"
                onClick={() => addNode(kind)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-2xs"
              >
                <Icon className="h-3.5 w-3.5 text-[#FF9F63]" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleActive}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isActive
                ? "border-[#FF9F63] bg-[#FFF4EC] text-[#C96426]"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isActive ? "bg-[#FF9F63]" : "bg-slate-300"
              }`}
            />
            {isActive ? "Active" : "Inactive"}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save
          </button>
        </div>
      </header>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="relative flex-1 bg-slate-50/40">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={workflowNodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
          >
            <Background gap={20} color="#E2E8F0" />
            <Controls />
            <MiniMap
              nodeColor={(n) =>
                n.type === "webhook" || n.type === "if" ? "#FF9F63" : "#63CFFF"
              }
            />
          </ReactFlow>
        </div>

        <aside className="w-88 shrink-0 overflow-y-auto border-l border-slate-200 bg-white p-5">
          {!selectedNode ? (
            <div className="space-y-4">
              <h2 className="font-display text-2xl text-slate-900">
                Inspector
              </h2>
              <p className="text-xs text-slate-500">
                Click any node on the canvas to edit its configuration, or add a
                new node from the toolbar above.
              </p>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Public Webhook URL
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-700">
                    {webhookUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(webhookUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Test Webhook Trigger
                </p>
                <textarea
                  rows={5}
                  value={testPayload}
                  onChange={(e) => setTestPayload(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs outline-none focus:border-[#63CFFF] focus:bg-white"
                />
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestTrigger}
                  className="btn-accent mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs"
                >
                  {testing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Fire test webhook
                </button>
                {!isActive && (
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Tip: Activate &amp; Save the workflow before firing the webhook.
                  </p>
                )}

                {testResult && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <p className="font-semibold text-slate-800">
                      Status:{" "}
                      <span
                        className={
                          testResult.status === "success"
                            ? "text-emerald-600"
                            : "text-red-600"
                        }
                      >
                        {testResult.status}
                      </span>
                    </p>
                    <Link
                      to={`/executions/${testResult.executionId}`}
                      className="mt-1 inline-flex items-center gap-1 font-medium text-[#0B6B94] underline"
                    >
                      Inspect execution logs
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <NodeConfigPanel
              node={selectedNode}
              credentials={credentials}
              onChange={updateSelectedNodeData}
              onDelete={deleteSelectedNode}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

function NodeConfigPanel({
  node,
  credentials,
  onChange,
  onDelete,
}: {
  node: Node;
  credentials: CredentialItem[];
  onChange: (patch: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const data = (node.data as Record<string, unknown>) ?? {};
  const [jsonDraft, setJsonDraft] = useState<string>("");
  const [jsonErr, setJsonErr] = useState<string | null>(null);

  useEffect(() => {
    setJsonErr(null);
    if (node.type === "set") {
      setJsonDraft(JSON.stringify(data.values ?? {}, null, 2));
    } else if (node.type === "http") {
      setJsonDraft(JSON.stringify(data.body ?? {}, null, 2));
    }
  }, [node.id, node.type]);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9F63]">
            {node.type} node
          </p>
          <h2 className="font-display text-2xl text-slate-900">{node.id}</h2>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
          title="Delete node"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">
          Label
        </label>
        <input
          type="text"
          value={String(data.label ?? "")}
          onChange={(e) => onChange({ label: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#63CFFF]"
        />
      </div>

      {node.type === "webhook" && (
        <p className="rounded-xl bg-[#FFF4EC] p-3 text-xs text-slate-700">
          Entry trigger node. Incoming JSON payloads are exposed downstream as{" "}
          <code className="font-mono font-semibold">{`{{${node.id}.field}}`}</code>.
        </p>
      )}

      {node.type === "set" && (
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Values (JSON, supports {`{{nodeId.path}}`})
          </label>
          <textarea
            rows={7}
            value={jsonDraft}
            onChange={(e) => {
              setJsonDraft(e.target.value);
              try {
                const parsed = JSON.parse(e.target.value);
                setJsonErr(null);
                onChange({ values: parsed });
              } catch {
                setJsonErr("Invalid JSON");
              }
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-[#63CFFF] focus:bg-white"
          />
          {jsonErr && <p className="mt-1 text-xs text-red-600">{jsonErr}</p>}
        </div>
      )}

      {node.type === "if" && (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Left Value / Expression
            </label>
            <input
              type="text"
              value={String(data.left ?? "")}
              onChange={(e) => onChange({ left: e.target.value })}
              placeholder="{{webhook_1.amount}}"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Operator
            </label>
            <select
              value={String(data.operator ?? "equals")}
              onChange={(e) => onChange({ operator: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#63CFFF]"
            >
              <option value="equals">equals (===)</option>
              <option value="not_equals">not_equals (!==)</option>
              <option value="gt">greater than (&gt;)</option>
              <option value="lt">less than (&lt;)</option>
              <option value="contains">contains</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Right Value
            </label>
            <input
              type="text"
              value={String(data.right ?? "")}
              onChange={(e) => {
                const raw = e.target.value;
                const num = Number(raw);
                onChange({
                  right: raw !== "" && !Number.isNaN(num) ? num : raw,
                });
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
            />
          </div>
        </div>
      )}

      {node.type === "http" && (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Method
            </label>
            <select
              value={String(data.method ?? "GET")}
              onChange={(e) => onChange({ method: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#63CFFF]"
            >
              {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              URL
            </label>
            <input
              type="text"
              value={String(data.url ?? "")}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="https://api.example.com/hook"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Credential (optional)
            </label>
            <select
              value={String(data.credentialId ?? "")}
              onChange={(e) =>
                onChange({
                  credentialId: e.target.value || undefined,
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#63CFFF]"
            >
              <option value="">None</option>
              {credentials.map((cred) => (
                <option key={cred._id} value={cred._id}>
                  {cred.name} ({cred.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              JSON Body
            </label>
            <textarea
              rows={5}
              value={jsonDraft}
              onChange={(e) => {
                setJsonDraft(e.target.value);
                try {
                  const parsed = JSON.parse(e.target.value);
                  setJsonErr(null);
                  onChange({ body: parsed });
                } catch {
                  setJsonErr("Invalid JSON");
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-[#63CFFF] focus:bg-white"
            />
            {jsonErr && <p className="mt-1 text-xs text-red-600">{jsonErr}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
