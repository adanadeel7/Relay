export type ExecutionResults = Record<string, unknown>;

export type NodeBranch = "true" | "false";

export type NodeLogStatus = "success" | "failed";


export interface NodeExecutionResult {
  output: unknown;
  branch?: NodeBranch;
}


export interface NodeLogEntry {
  nodeId: string;
  nodeType: string;
  status: NodeLogStatus;
  input: unknown;
  output: unknown;
  error?: string;
  startedAt: Date;
  finishedAt: Date;
  durationMs: number;
}


export interface NodeExecutionContext {
  orgId: string;
  workflowId: string;
  executionId?: string;
  nodeId: string;
  nodeType: string;
}


export type NodeHandler<TConfig = Record<string, unknown>> = (
  config: TConfig,
  results: ExecutionResults,
  context?: NodeExecutionContext
) => Promise<NodeExecutionResult> | NodeExecutionResult;