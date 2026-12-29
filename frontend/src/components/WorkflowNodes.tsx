import { Handle, Position, type NodeProps } from "@xyflow/react";
import { GitBranch, Globe, Sliders, Webhook } from "lucide-react";

function NodeShell({
  selected,
  badge,
  accentClass,
  icon,
  title,
  subtitle,
  children,
}: {
  selected?: boolean;
  badge: string;
  accentClass: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`min-w-[210px] rounded-2xl border bg-white px-4 py-3 shadow-xs transition ${
        selected
          ? "border-[#63CFFF] ring-2 ring-[#63CFFF]/35"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accentClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {badge}
          </p>
          <p className="truncate text-sm font-semibold text-slate-900">
            {title}
          </p>
        </div>
      </div>
      {subtitle && (
        <p className="mt-2 truncate rounded-lg bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-500">
          {subtitle}
        </p>
      )}
      {children}
    </div>
  );
}

export function WebhookNode({ id, data, selected }: NodeProps) {
  const label = String((data as Record<string, unknown>)?.label || "Webhook Trigger");
  return (
    <NodeShell
      selected={selected}
      badge="Trigger"
      accentClass="bg-[#FFF4EC] text-[#FF9F63]"
      icon={<Webhook className="h-4 w-4" />}
      title={label}
      subtitle={`id: ${id}`}
    >
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-[#FF9F63]"
      />
    </NodeShell>
  );
}

export function SetNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "Set Values");
  const count =
    d?.values && typeof d.values === "object"
      ? Object.keys(d.values as Record<string, unknown>).length
      : 0;

  return (
    <NodeShell
      selected={selected}
      badge="Transform"
      accentClass="bg-[#EEFAFF] text-[#0B6B94]"
      icon={<Sliders className="h-4 w-4" />}
      title={label}
      subtitle={`${id} • ${count} field${count === 1 ? "" : "s"}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-[#63CFFF]" />
      <Handle type="source" position={Position.Right} className="!bg-[#63CFFF]" />
    </NodeShell>
  );
}

export function IfNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "IF Condition");
  const op = String(d?.operator || "equals");

  return (
    <NodeShell
      selected={selected}
      badge="Condition"
      accentClass="bg-[#FFF4EC] text-[#C96426]"
      icon={<GitBranch className="h-4 w-4" />}
      title={label}
      subtitle={`${id} • ${op}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-slate-400" />
      <div className="mt-2.5 flex justify-end gap-3 text-[10px] font-semibold">
        <span className="text-emerald-600">true →</span>
        <span className="text-rose-500">false →</span>
      </div>
      <Handle
        type="source"
        id="true"
        position={Position.Right}
        style={{ top: "36%" }}
        className="!bg-emerald-500"
      />
      <Handle
        type="source"
        id="false"
        position={Position.Right}
        style={{ top: "74%" }}
        className="!bg-rose-500"
      />
    </NodeShell>
  );
}

export function HttpNode({ id, data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const label = String(d?.label || "HTTP Request");
  const method = String(d?.method || "GET").toUpperCase();
  const url = String(d?.url || "Configure URL");

  return (
    <NodeShell
      selected={selected}
      badge="Action"
      accentClass="bg-[#EEFAFF] text-[#0B6B94]"
      icon={<Globe className="h-4 w-4" />}
      title={label}
      subtitle={`${method} ${url} (${id})`}
    >
      <Handle type="target" position={Position.Left} className="!bg-[#63CFFF]" />
      <Handle type="source" position={Position.Right} className="!bg-[#63CFFF]" />
    </NodeShell>
  );
}

export const workflowNodeTypes = {
  webhook: WebhookNode,
  set: SetNode,
  if: IfNode,
  http: HttpNode,
};
