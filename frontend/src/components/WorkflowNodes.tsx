import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { GitBranch, Globe, Sliders, StickyNote, Webhook, Zap } from "lucide-react";

/**
 * 1. WEBHOOK TRIGGER — Make.com solid coral circle with bottom-left trigger badge
 */
export function WebhookNode({ id, data, selected }: NodeProps) {
  const label = String((data as Record<string, unknown>)?.label || "Webhook");

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-24 w-24 items-center justify-center rounded-full bg-[#FF9F63] text-white shadow-md transition ${
          selected
            ? "ring-4 ring-[#FF9F63]/35 scale-[1.03]"
            : "hover:scale-[1.02] hover:shadow-lg"
        }`}
      >
        <Webhook className="h-10 w-10 stroke-[1.9]" />

        <div className="absolute -bottom-1 -left-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-[#FF9F63] shadow-sm">
          <Zap className="h-3.5 w-3.5 fill-current" />
        </div>

        <Handle
          type="source"
          position={Position.Right}
          className="!-right-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-[#FF9F63]"
        />
      </div>

      <div className="mt-2.5 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
            {label}
          </p>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">
            {id}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-400">Custom webhook</p>
      </div>
    </div>
  );
}

/**
 * 2. SET TRANSFORM — Make.com sky-blue circle with field count pill
 */
export function SetNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "Set Values");
  const count =
    d?.values && typeof d.values === "object"
      ? Object.keys(d.values as Record<string, unknown>).length
      : 0;

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-24 w-24 items-center justify-center rounded-full bg-[#63CFFF] text-[#091E2C] shadow-md transition ${
          selected
            ? "ring-4 ring-[#63CFFF]/45 scale-[1.03]"
            : "hover:scale-[1.02] hover:shadow-lg"
        }`}
      >
        <Sliders className="h-9 w-9 stroke-[2]" />

        <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-slate-900 px-1.5 font-mono text-[10px] font-bold text-white shadow-xs">
          {count}
        </span>

        <Handle
          type="target"
          position={Position.Left}
          className="!-left-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-[#63CFFF]"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="!-right-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-[#63CFFF]"
        />
      </div>

      <div className="mt-2.5 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
            {label}
          </p>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">
            {id}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Transform {count} field{count === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}

/**
 * 3. IF ROUTER — Make.com-style Router circle with true / false branch handles
 */
export function IfNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "Router (IF)");
  const op = String(d?.operator || "equals");

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md transition ${
          selected
            ? "ring-4 ring-emerald-400/40 scale-[1.03]"
            : "hover:scale-[1.02] hover:shadow-lg"
        }`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/20">
          <GitBranch className="h-6 w-6 stroke-[2.2]" />
        </div>

        <Handle
          type="target"
          position={Position.Left}
          className="!-left-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-emerald-500"
        />

        <Handle
          type="source"
          id="true"
          position={Position.Right}
          style={{ top: "28%", right: "-7px" }}
          className="!h-3.5 !w-3.5 !border-2 !border-white !bg-emerald-600"
        />
        <span className="pointer-events-none absolute -right-11 top-[19%] rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
          true
        </span>

        <Handle
          type="source"
          id="false"
          position={Position.Right}
          style={{ top: "72%", right: "-7px" }}
          className="!h-3.5 !w-3.5 !border-2 !border-white !bg-rose-500"
        />
        <span className="pointer-events-none absolute -right-12 top-[63%] rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
          false
        </span>
      </div>

      <div className="mt-2.5 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
            {label}
          </p>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">
            {id}
          </span>
        </div>
        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
          if ({op})
        </p>
      </div>
    </div>
  );
}

/**
 * 4. HTTP ACTION — Make.com vibrant module circle with top-right HTTP method badge
 */
export function HttpNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "HTTP Request");
  const method = String(d?.method || "GET").toUpperCase();
  const url = String(d?.url || "Configure URL");

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#63CFFF] bg-white text-[#0B6B94] shadow-md transition ${
          selected
            ? "ring-4 ring-[#63CFFF]/40 scale-[1.03]"
            : "hover:scale-[1.02] hover:shadow-lg"
        }`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEFAFF]">
          <Globe className="h-8 w-8 stroke-[1.9]" />
        </div>

        <span className="absolute -right-1 -top-1 rounded-full border-2 border-white bg-[#FF9F63] px-2 py-0.5 font-mono text-[9px] font-bold text-white shadow-xs">
          {method}
        </span>

        <Handle
          type="target"
          position={Position.Left}
          className="!-left-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-[#63CFFF]"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="!-right-2 !h-3.5 !w-3.5 !border-2 !border-white !bg-[#63CFFF]"
        />
      </div>

      <div className="mt-2.5 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
            {label}
          </p>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">
            {id}
          </span>
        </div>
        <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-400">
          {url}
        </p>
      </div>
    </div>
  );
}

/**
 * 5. STICKY NOTE — n8n-style draggable workflow annotation note
 */
export function NoteNode({ id, data, selected }: NodeProps) {
  const { setNodes } = useReactFlow();
  const d = data as Record<string, unknown>;
  const title = String(d?.label || "Note");
  const text = String(d?.text || "");

  function updateField(patch: Record<string, unknown>) {
    setNodes((nodes) =>
      nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
    );
  }

  return (
    <div
      className={`w-64 overflow-hidden rounded-2xl border bg-[#FFFBF2] shadow-sm transition ${
        selected
          ? "border-[#FF9F63] ring-4 ring-[#FF9F63]/20"
          : "border-[#FF9F63]/45 hover:border-[#FF9F63]"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-[#FF9F63]/25 bg-[#FFF4EC] px-3 py-2">
        <StickyNote className="h-3.5 w-3.5 shrink-0 text-[#FF9F63]" />
        <input
          type="text"
          value={title}
          onChange={(e) => updateField({ label: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          placeholder="Note title"
          className="nodrag min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
        />
      </div>
      <div className="p-3">
        <textarea
          rows={4}
          value={text}
          onChange={(e) => updateField({ text: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          placeholder="Write notes, reminders, or docs for this workflow…"
          className="nodrag nowheel w-full resize-y bg-transparent text-xs leading-relaxed text-slate-700 outline-none placeholder:text-slate-400"
        />
      </div>
    </div>
  );
}

export const workflowNodeTypes = {
  webhook: WebhookNode,
  set: SetNode,
  if: IfNode,
  http: HttpNode,
  note: NoteNode,
};
