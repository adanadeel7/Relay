import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
  addEdge,
  Background,
  Controls,
  ReactFlow,
  SelectionMode,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Activity,
  ArrowLeft,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  GitBranch,
  Globe,
  KeyRound,
  LayoutGrid,
  Loader2,
  Play,
  Plus,
  Save,
  Settings,
  Sliders,
  StickyNote,
  Trash2,
  Webhook,
  X,
} from "lucide-react";
import axios from "axios";
import { API_BASE_URL, api, extractApiError } from "../api/client";
import { workflowNodeTypes } from "../components/WorkflowNodes";
import type { CredentialItem, WorkflowItem } from "../types/api";

type NodeKind = "webhook" | "set" | "if" | "http" | "note";

const railItems = [
  { to: "/dashboard", label: "Workflows", icon: LayoutGrid },
  { to: "/executions", label: "Runs", icon: Activity },
  { to: "/credentials", label: "Vault", icon: KeyRound },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Workflow() {
  const { id } = useParams<{ id: string }>();

  const [workflow, setWorkflow] = useState<WorkflowItem | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showTestDrawer, setShowTestDrawer] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const [credentials, setCredentials] = useState<CredentialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isHydratedRef = useRef(false);
  const lastSavedSnapshotRef = useRef<string>("");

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

        const loadedNodes = wf.nodes.map((n) => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data ?? {},
        }));
        const loadedEdges = wf.edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? undefined,
          targetHandle: e.targetHandle ?? undefined,
        }));

        setNodes(loadedNodes);
        setEdges(loadedEdges);
        lastSavedSnapshotRef.current = JSON.stringify({
          name: wf.name,
          description: wf.description || "",
          nodes: loadedNodes.map((n) => ({
            id: n.id,
            type: n.type,
            position: n.position,
            data: n.data,
          })),
          edges: loadedEdges.map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle ?? null,
            targetHandle: e.targetHandle ?? null,
          })),
        });
        isHydratedRef.current = true;
        setIsDirty(false);
        setSaveState("saved");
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
      const edgeStyle =
        connection.sourceHandle === "true"
          ? { stroke: "#10B981", strokeWidth: 2.5, strokeDasharray: "6 6" }
          : connection.sourceHandle === "false"
            ? { stroke: "#F43F5E", strokeWidth: 2.5, strokeDasharray: "6 6" }
            : undefined;

      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: `edge_${connection.source}_${connection.sourceHandle ?? "out"}_${connection.target}_${Date.now()}`,
            style: edgeStyle,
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
      webhook: { label: "Webhook" },
      set: { label: "Set Values", values: { status: "processed" } },
      if: {
        label: "Router",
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
      note: {
        label: "Workflow Note",
        text: "",
      },
    };

    const newNode: Node = {
      id: nodeId,
      type: kind,
      position: {
        x: 180 + nodes.length * 160,
        y: 160 + (nodes.length % 3) * 70,
      },
      data: defaults[kind],
    };

    setNodes((prev) => [...prev, newNode]);
    if (kind !== "note") {
      setSelectedNodeId(nodeId);
    }
    setShowTestDrawer(false);
    setShowAddMenu(false);
  }

  function handleCenterView() {
    rfInstance?.fitView({ padding: 0.25, duration: 450 });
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

  const buildSavePayload = useCallback(
    () => ({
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
    }),
    [name, description, isActive, nodes, edges],
  );

  const handleSave = useCallback(async () => {
    if (!id) return;
    setSaving(true);
    setSaveState("saving");
    setError(null);

    try {
      const payload = buildSavePayload();
      const res = await api.put<{ data: WorkflowItem }>(
        `/api/workflows/${id}`,
        payload,
      );
      setWorkflow(res.data.data);
      lastSavedSnapshotRef.current = JSON.stringify({
        name: payload.name,
        description: payload.description,
        nodes: payload.nodes,
        edges: payload.edges,
      });
      setIsDirty(false);
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setError(extractApiError(err).message);
    } finally {
      setSaving(false);
    }
  }, [id, buildSavePayload]);

  // Debounced autosave
  useEffect(() => {
    if (!isHydratedRef.current || loading || !id) return;

    const currentSnapshot = JSON.stringify({
      name: name.trim() || "Untitled Workflow",
      description,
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
    });

    if (currentSnapshot === lastSavedSnapshotRef.current) {
      return;
    }

    setIsDirty(true);
    setSaveState("dirty");

    const timer = window.setTimeout(() => {
      handleSave();
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [id, loading, name, description, nodes, edges, handleSave]);

  // Refresh / tab close guard
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty || saving) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, saving]);

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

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
  const multiSelectedIds = nodes.filter((n) => n.selected).map((n) => n.id);
  const webhookUrl = id ? `${API_BASE_URL}/hooks/${id}` : "";

  function deleteMultiSelected() {
    if (multiSelectedIds.length === 0) return;
    const idSet = new Set(multiSelectedIds);
    setNodes((prev) => prev.filter((n) => !idSet.has(n.id)));
    setEdges((prev) =>
      prev.filter((e) => !idSet.has(e.source) && !idSet.has(e.target)),
    );
    if (selectedNodeId && idSet.has(selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }

  function clearMultiSelection() {
    setNodes((prev) => prev.map((n) => (n.selected ? { ...n, selected: false } : n)));
  }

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
    <div className="flex h-screen w-screen overflow-hidden bg-white text-slate-900">
      {/* Slim Make.com-style left icon rail */}
      <aside className="flex w-[72px] shrink-0 flex-col items-center border-r border-slate-200 bg-white py-4">
        <Link
          to="/dashboard"
          className="mb-6 flex items-baseline gap-0.5"
          title="Relay Dashboard"
        >
          <span className="font-display text-3xl text-slate-900">R</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF9F63]" />
        </Link>

        <nav className="flex flex-1 flex-col items-center gap-2">
          {railItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive: active }) =>
                `flex w-14 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition ${
                  active
                    ? "bg-[#63CFFF]/20 text-[#091E2C]"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main canvas + shrinkable right inspector */}
      <div className="flex min-w-0 flex-1 overflow-hidden bg-white">
        <div className="relative min-w-0 flex-1 bg-white">
          {/* Floating top-left title pill */}
          <div className="pointer-events-auto absolute left-4 top-4 z-10 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-sm backdrop-blur-xs">
            <Link
              to="/dashboard"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              title="Back to workflows"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="font-display w-56 rounded-lg border border-transparent px-1.5 py-0.5 text-2xl leading-none text-slate-900 outline-none focus:border-slate-200 focus:bg-slate-50 sm:w-72"
            />

            {saveState === "saving" && (
              <span className="rounded-full bg-[#EEFAFF] px-2 py-0.5 text-[11px] font-medium text-[#0B6B94]">
                Saving…
              </span>
            )}
            {saveState === "dirty" && (
              <span className="rounded-full bg-[#FFF4EC] px-2 py-0.5 text-[11px] font-medium text-[#C96426]">
                Unsaved
              </span>
            )}
            {saveState === "saved" && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Saved
              </span>
            )}
            {saveState === "error" && (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600">
                Error
              </span>
            )}
          </div>

          {/* Floating top-right status pill */}
          <div className="pointer-events-auto absolute right-4 top-4 z-10 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-sm backdrop-blur-xs">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(webhookUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Copy public webhook URL"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied URL" : "Webhook URL"}
            </button>

            <div className="h-5 w-px bg-slate-200" />

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={handleToggleActive}
              className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-xs font-semibold text-slate-700"
            >
              <span
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                  isActive ? "bg-[#FF9F63]" : "bg-slate-200"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition ${
                    isActive ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </span>
              <span>{isActive ? "Active" : "Inactive"}</span>
            </button>
          </div>

          {error && (
            <div className="absolute left-1/2 top-20 z-20 -translate-x-1/2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 shadow-sm">
              {error}
            </div>
          )}

          {multiSelectedIds.length > 1 && (
            <div className="animate-pop-in pointer-events-auto absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-[#63CFFF] bg-white/95 px-3.5 py-2 text-xs shadow-md backdrop-blur-xs">
              <span className="font-semibold text-slate-800">
                {multiSelectedIds.length} selected
              </span>
              <span className="text-[11px] text-slate-400">
                (drag to move together)
              </span>
              <div className="h-4 w-px bg-slate-200" />
              <button
                type="button"
                onClick={deleteMultiSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 font-semibold text-red-600 transition hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
              <button
                type="button"
                onClick={clearMultiSelection}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Clear selection"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Full white React Flow canvas with dotted Make.com-style connectors */}
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={workflowNodeTypes}
            onInit={setRfInstance}
            nodesDraggable
            panOnDrag
            selectionOnDrag={false}
            selectionKeyCode="Shift"
            multiSelectionKeyCode={["Shift", "Meta", "Control"]}
            selectionMode={SelectionMode.Partial}
            defaultEdgeOptions={{
              type: "smoothstep",
              animated: true,
              style: {
                stroke: "#94A3B8",
                strokeWidth: 2.5,
                strokeDasharray: "6 6",
              },
            }}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(e, node) => {
              if (e.shiftKey || e.metaKey || e.ctrlKey) {
                setSelectedNodeId(null);
                return;
              }
              setShowTestDrawer(false);
              setShowAddMenu(false);
              setSelectedNodeId(node.id);
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setShowTestDrawer(false);
              setShowAddMenu(false);
            }}
            fitView
            className={`bg-white ${testing ? "relay-running-canvas" : ""}`}
          >
            <Background gap={26} size={1.2} color="#E2E8F0" />
            <Controls position="bottom-left" />
          </ReactFlow>

          {/* Floating Make.com-style bottom action dock */}
          <div className="pointer-events-auto absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-lg backdrop-blur-xs">
            <button
              type="button"
              onClick={() => {
                setSelectedNodeId(null);
                setShowAddMenu(false);
                setShowTestDrawer((v) => !v);
              }}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Run once
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save
            </button>

            <button
              type="button"
              onClick={handleCenterView}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              title="Center canvas on workflow"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#0B6B94]" />
              <span className="hidden sm:inline">Center</span>
            </button>

            <div className="mx-1 h-6 w-px bg-slate-200" />

            <div className="relative flex items-center gap-1">
              {(
                [
                  { kind: "webhook", label: "Webhook", icon: Webhook },
                  { kind: "set", label: "Set", icon: Sliders },
                  { kind: "if", label: "Router", icon: GitBranch },
                  { kind: "http", label: "HTTP", icon: Globe },
                  { kind: "note", label: "Note", icon: StickyNote },
                ] as const
              ).map(({ kind, label, icon: Icon }) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => addNode(kind)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  title={`Add ${label} node`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#FF9F63]" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowAddMenu((v) => !v)}
                className="btn-accent ml-1 flex h-8 w-8 items-center justify-center rounded-full shadow-xs"
                title="Add module"
              >
                <Plus className="h-4 w-4" />
              </button>

              {showAddMenu && (
                <div className="animate-pop-in absolute bottom-12 right-0 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Add Module
                  </p>
                  {(
                    [
                      {
                        kind: "webhook",
                        title: "Webhook Trigger",
                        sub: "Start on HTTP POST",
                        icon: Webhook,
                      },
                      {
                        kind: "set",
                        title: "Set Values",
                        sub: "Map & transform data",
                        icon: Sliders,
                      },
                      {
                        kind: "if",
                        title: "Router (IF)",
                        sub: "Branch true / false",
                        icon: GitBranch,
                      },
                      {
                        kind: "http",
                        title: "HTTP Request",
                        sub: "Call any external API",
                        icon: Globe,
                      },
                      {
                        kind: "note",
                        title: "Sticky Note",
                        sub: "Annotate your canvas",
                        icon: StickyNote,
                      },
                    ] as const
                  ).map(({ kind, title, sub, icon: Icon }) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => addNode(kind)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-50"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF4EC] text-[#FF9F63]">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          {title}
                        </p>
                        <p className="text-[10px] text-slate-400">{sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Make.com-style Floating Node Settings Modal */}
        {selectedNode && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/15 p-4 backdrop-blur-[1px]"
            onClick={() => setSelectedNodeId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-pop-in w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <NodeSettingsModal
                node={selectedNode}
                webhookUrl={webhookUrl}
                copied={copied}
                onCopyWebhook={() => {
                  navigator.clipboard.writeText(webhookUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                credentials={credentials}
                onSave={(nextData) => {
                  updateSelectedNodeData(nextData);
                  setSelectedNodeId(null);
                }}
                onCancel={() => setSelectedNodeId(null)}
                onDelete={deleteSelectedNode}
              />
            </div>
          </div>
        )}

        {/* Shrink-workspace Run Once / Test Webhook drawer */}
        {showTestDrawer && !selectedNode && (
          <aside className="animate-drawer-in flex h-full w-96 shrink-0 flex-col border-l border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF9F63]">
                  Live Runner
                </p>
                <h2 className="font-display text-2xl leading-tight text-slate-900">
                  Run Once
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTestDrawer(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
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
                  JSON Trigger Payload
                </p>
                <textarea
                  rows={7}
                  value={testPayload}
                  onChange={(e) => setTestPayload(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs outline-none focus:border-[#63CFFF] focus:bg-white"
                />
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestTrigger}
                  className="btn-primary mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs"
                >
                  {testing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  Fire test webhook
                </button>
                {!isActive && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Tip: Toggle Active in the top-right pill before firing the webhook.
                  </p>
                )}

                {testResult && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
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
          </aside>
        )}
      </div>
    </div>
  );
}

function NodeSettingsModal({
  node,
  webhookUrl,
  copied,
  onCopyWebhook,
  credentials,
  onSave,
  onCancel,
  onDelete,
}: {
  node: Node;
  webhookUrl: string;
  copied: boolean;
  onCopyWebhook: () => void;
  credentials: CredentialItem[];
  onSave: (nextData: Record<string, unknown>) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const initialData = (node.data as Record<string, unknown>) ?? {};
  const [draft, setDraft] = useState<Record<string, unknown>>(initialData);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [jsonDraft, setJsonDraft] = useState<string>("");
  const [headersDraft, setHeadersDraft] = useState<string>("{}");
  const [jsonErr, setJsonErr] = useState<string | null>(null);

  useEffect(() => {
    const d = (node.data as Record<string, unknown>) ?? {};
    setDraft(d);
    setShowAdvanced(false);
    setJsonErr(null);
    if (node.type === "set") {
      setJsonDraft(JSON.stringify(d.values ?? {}, null, 2));
    } else if (node.type === "http") {
      setJsonDraft(JSON.stringify(d.body ?? {}, null, 2));
      setHeadersDraft(JSON.stringify(d.headers ?? {}, null, 2));
    }
  }, [node.id, node.type, node.data]);

  const accentBarColor =
    node.type === "webhook"
      ? "bg-[#FF9F63]"
      : node.type === "if"
        ? "bg-emerald-500"
        : "bg-[#63CFFF]";

  const titleMap: Record<string, string> = {
    webhook: "Webhooks",
    set: "Set Values",
    if: "Router (IF Condition)",
    http: "HTTP Request",
    note: "Sticky Note",
  };

  function commitSave() {
    if (jsonErr) return;
    onSave(draft);
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-3xl leading-none text-slate-900">
            {titleMap[node.type || ""] || "Module Settings"}
          </h2>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
            {node.id}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            title="Delete module"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Colored Make.com accent divider */}
      <div className={`h-[2px] w-full ${accentBarColor}`} />

      {/* Body */}
      <div className="max-h-[60vh] space-y-4 overflow-y-auto px-6 py-5">
        {node.type === "webhook" && (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Webhook <span className="text-[#FF9F63]">*</span>
              </label>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex w-10 shrink-0 items-center justify-center bg-[#FF9F63] text-white">
                  <Webhook className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  readOnly
                  value={webhookUrl}
                  className="min-w-0 flex-1 bg-slate-50/50 px-3 py-2 font-mono text-xs text-slate-700 outline-none"
                />
                <button
                  type="button"
                  onClick={onCopyWebhook}
                  className="border-l border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Send any JSON POST request to this endpoint. Downstream modules
                can read values using{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800">{`{{${node.id}.field}}`}</code>
                .
              </p>
            </div>
          </div>
        )}

        {node.type === "set" && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Output Fields (JSON) <span className="text-[#FF9F63]">*</span>
            </label>
            <textarea
              rows={7}
              value={jsonDraft}
              onChange={(e) => {
                setJsonDraft(e.target.value);
                try {
                  const parsed = JSON.parse(e.target.value);
                  setJsonErr(null);
                  setDraft((prev) => ({ ...prev, values: parsed }));
                } catch {
                  setJsonErr("Invalid JSON syntax");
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
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Left Value / Expression <span className="text-[#FF9F63]">*</span>
              </label>
              <input
                type="text"
                value={String(draft.left ?? "")}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, left: e.target.value }))
                }
                placeholder="{{webhook_1.amount}}"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Operator
                </label>
                <select
                  value={String(draft.operator ?? "equals")}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, operator: e.target.value }))
                  }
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
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Right Value
                </label>
                <input
                  type="text"
                  value={String(draft.right ?? "")}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    setDraft((prev) => ({
                      ...prev,
                      right: raw !== "" && !Number.isNaN(num) ? num : raw,
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
                />
              </div>
            </div>
          </div>
        )}

        {node.type === "http" && (
          <div className="space-y-3.5">
            <div className="flex gap-2">
              <div className="w-28 shrink-0">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Method
                </label>
                <select
                  value={String(draft.method ?? "GET")}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, method: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-semibold outline-none focus:border-[#63CFFF]"
                >
                  {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0 flex-1">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  URL <span className="text-[#FF9F63]">*</span>
                </label>
                <input
                  type="text"
                  value={String(draft.url ?? "")}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, url: e.target.value }))
                  }
                  placeholder="https://api.example.com/endpoint"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#63CFFF]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Credential
              </label>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex w-10 shrink-0 items-center justify-center bg-[#63CFFF] text-[#091E2C]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <select
                  value={String(draft.credentialId ?? "")}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      credentialId: e.target.value || undefined,
                    }))
                  }
                  className="min-w-0 flex-1 bg-white px-3 py-2 text-sm outline-none"
                >
                  <option value="">None (no auth header)</option>
                  {credentials.map((cred) => (
                    <option key={cred._id} value={cred._id}>
                      {cred.name} ({cred.type})
                    </option>
                  ))}
                </select>
                <Link
                  to="/credentials"
                  className="flex items-center border-l border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Add
                </Link>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Request Body (JSON)
              </label>
              <textarea
                rows={4}
                value={jsonDraft}
                onChange={(e) => {
                  setJsonDraft(e.target.value);
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setJsonErr(null);
                    setDraft((prev) => ({ ...prev, body: parsed }));
                  } catch {
                    setJsonErr("Invalid JSON syntax");
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-[#63CFFF] focus:bg-white"
              />
              {jsonErr && <p className="mt-1 text-xs text-red-600">{jsonErr}</p>}
            </div>
          </div>
        )}

        {node.type === "note" && (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Note Title
              </label>
              <input
                type="text"
                value={String(draft.label ?? "")}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, label: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#63CFFF]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Content
              </label>
              <textarea
                rows={5}
                value={String(draft.text ?? "")}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, text: e.target.value }))
                }
                placeholder="Write notes or documentation for your team…"
                className="w-full rounded-xl border border-slate-200 bg-[#FFFBF2] p-3 text-xs leading-relaxed outline-none focus:border-[#FF9F63]"
              />
            </div>
          </div>
        )}

        {/* Advanced Settings section (toggled from footer switch) */}
        {showAdvanced && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Advanced Settings
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Module Label
              </label>
              <input
                type="text"
                value={String(draft.label ?? "")}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, label: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#63CFFF]"
              />
            </div>

            {node.type === "http" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Custom Headers (JSON)
                </label>
                <textarea
                  rows={3}
                  value={headersDraft}
                  onChange={(e) => {
                    setHeadersDraft(e.target.value);
                    try {
                      const parsed = JSON.parse(e.target.value);
                      setJsonErr(null);
                      setDraft((prev) => ({ ...prev, headers: parsed }));
                    } catch {
                      setJsonErr("Invalid headers JSON");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-xs outline-none focus:border-[#63CFFF]"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Make.com-style Footer: Show advanced settings + Cancel / Save */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
        <button
          type="button"
          role="switch"
          aria-checked={showAdvanced}
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <span
            className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition ${
              showAdvanced ? "bg-[#FF9F63]" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition ${
                showAdvanced ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </span>
          Show advanced settings
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={Boolean(jsonErr)}
            onClick={commitSave}
            className="btn-primary rounded-xl px-5 py-2 text-xs"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
