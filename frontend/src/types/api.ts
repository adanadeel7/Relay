export type Role = "owner" | "admin" | "member";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: Role;
}

export interface OrgMember {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface WorkflowNode {
  id: string;
  type: "webhook" | "set" | "if" | "http" | string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface WorkflowItem {
  _id: string;
  orgId: string;
  createdBy: string;
  name: string;
  description: string;
  isActive: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type ExecutionStatus = "running" | "success" | "failed";

export interface NodeLogEntry {
  nodeId: string;
  nodeType: string;
  status: "success" | "failed";
  input: unknown;
  output: unknown;
  error?: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
}

export interface ExecutionItem {
  _id: string;
  orgId: string;
  workflowId: string;
  status: ExecutionStatus;
  triggerPayload?: unknown;
  nodeLogs?: NodeLogEntry[];
  error?: string;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  createdAt: string;
  updatedAt: string;
}

export type CredentialType =
  | "BEARER_TOKEN"
  | "API_KEY"
  | "BASIC_AUTH"
  | "CUSTOM_HEADER";

export interface CredentialItem {
  _id: string;
  id?: string;
  name: string;
  type: CredentialType;
  createdAt: string;
  updatedAt?: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface NormalizedApiError {
  status: "error";
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}
