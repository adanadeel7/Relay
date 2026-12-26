import { Types } from "mongoose";
import Execution, { IExecution } from "../models/Execution.models";
import { resolveExpressions } from "./resolve";
import { nodeRegistry } from "./registry";
import { ExecutionResults, NodeLogEntry } from "./types";

const MAX_STEPS = 100;

export interface WorkflowNode {
  id: string;
  type: string;
  data?: Record<string, unknown>;
}

export interface WorkflowEdge {
  id?: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface WorkflowGraph {
  _id: Types.ObjectId | string;
  orgId: Types.ObjectId | string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export async function runWorkflow(
  workflow: WorkflowGraph,
  triggerPayload: unknown
): Promise<IExecution> {
  const runStartedAt = new Date();

  const execution = await Execution.create({
    orgId: workflow.orgId,
    workflowId: workflow._id,
    status: "running",
    triggerPayload,
    nodeLogs: [],
    startedAt: runStartedAt,
  });

  const nodeLogs: NodeLogEntry[] = [];
  const results: ExecutionResults = {
    __triggerPayload: triggerPayload,
  };

  try {
    const triggerNode = workflow.nodes.find((n) => n.type === "webhook");
    if (!triggerNode) {
      throw new Error("Workflow is missing a trigger node (type: 'webhook').");
    }

    const nodeMap = new Map<string, WorkflowNode>();
    for (const node of workflow.nodes) {
      nodeMap.set(node.id, node);
    }

    const queue: WorkflowNode[] = [triggerNode];
    const visited = new Set<string>();
    let steps = 0;

    while (queue.length > 0) {
      if (steps >= MAX_STEPS) {
        throw new Error(
          `Execution aborted: exceeded maximum step limit (${MAX_STEPS}).`
        );
      }

      const node = queue.shift()!;

      if (visited.has(node.id)) {
        continue;
      }
      visited.add(node.id);
      steps++;

      const nodeStartedAt = new Date();
      let resolvedInput: unknown = node.data ?? {};

      try {
        resolvedInput = resolveExpressions(node.data ?? {}, results);

        const handler = nodeRegistry.get(node.type);
        if (!handler) {
          throw new Error(`No handler registered for node type "${node.type}".`);
        }

        const result = await handler(resolvedInput, results, {
          orgId: String(workflow.orgId),
          workflowId: String(workflow._id),
          executionId: String(execution._id),
          nodeId: node.id,
          nodeType: node.type,
        });

        const nodeFinishedAt = new Date();
        const durationMs = nodeFinishedAt.getTime() - nodeStartedAt.getTime();

        results[node.id] = result.output;
        nodeLogs.push({
          nodeId: node.id,
          nodeType: node.type,
          status: "success",
          input: resolvedInput,
          output: result.output,
          startedAt: nodeStartedAt,
          finishedAt: nodeFinishedAt,
          durationMs,
        });

        const outgoingEdges = workflow.edges.filter((edge) => {
          if (edge.source !== node.id) return false;
          if (result.branch) {
            return edge.sourceHandle === result.branch;
          }
          return true;
        });

        for (const edge of outgoingEdges) {
          const targetNode = nodeMap.get(edge.target);
          if (targetNode && !visited.has(targetNode.id)) {
            queue.push(targetNode);
          }
        }
      } catch (nodeErr) {
        const nodeFinishedAt = new Date();
        const errorMessage =
          nodeErr instanceof Error ? nodeErr.message : String(nodeErr);

        nodeLogs.push({
          nodeId: node.id,
          nodeType: node.type,
          status: "failed",
          input: resolvedInput,
          output: null,
          error: errorMessage,
          startedAt: nodeStartedAt,
          finishedAt: nodeFinishedAt,
          durationMs: nodeFinishedAt.getTime() - nodeStartedAt.getTime(),
        });

        const runFinishedAt = new Date();
        execution.status = "failed";
        execution.error = `Node "${node.id}" (${node.type}) failed: ${errorMessage}`;
        execution.nodeLogs = nodeLogs;
        execution.finishedAt = runFinishedAt;
        execution.durationMs = runFinishedAt.getTime() - runStartedAt.getTime();
        await execution.save();

        return execution;
      }
    }

    const runFinishedAt = new Date();
    execution.status = "success";
    execution.nodeLogs = nodeLogs;
    execution.finishedAt = runFinishedAt;
    execution.durationMs = runFinishedAt.getTime() - runStartedAt.getTime();
    await execution.save();

    return execution;
  } catch (topLevelErr) {
    const runFinishedAt = new Date();
    const errorMessage =
      topLevelErr instanceof Error ? topLevelErr.message : String(topLevelErr);

    execution.status = "failed";
    execution.error = errorMessage;
    execution.nodeLogs = nodeLogs;
    execution.finishedAt = runFinishedAt;
    execution.durationMs = runFinishedAt.getTime() - runStartedAt.getTime();
    await execution.save();

    return execution;
  }
}