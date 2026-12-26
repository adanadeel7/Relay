// src/schemas/workflow.schema.ts
import { z } from "zod";

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const workflowNodeSchema = z.object({
  id: z.string().min(1, "Node id is required"),
  type: z.string().min(1, "Node type is required"),
  position: z.object({
    x: z.number(),
    y: z.number(),
  }),
  data: z.record(z.string(), z.unknown()).default({}),
});

export const workflowEdgeSchema = z.object({
  id: z.string().min(1, "Edge id is required"),
  source: z.string().min(1, "Edge source is required"),
  target: z.string().min(1, "Edge target is required"),
  sourceHandle: z.string().nullable().optional(),
  targetHandle: z.string().nullable().optional(),
});

export const workflowIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, "Invalid workflow ID format"),
});

export const listWorkflowsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  search: z.string().trim().min(1).optional(),
});

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(1, "Workflow name is required").max(120),
  description: z.string().trim().max(500).default(""),
  isActive: z.boolean().default(false),
  nodes: z.array(workflowNodeSchema).default([]),
  edges: z.array(workflowEdgeSchema).default([]),
});

export const replaceWorkflowSchema = z.object({
  name: z.string().trim().min(1, "Workflow name is required").max(120),
  description: z.string().trim().max(500),
  isActive: z.boolean(),
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
});

export const patchWorkflowSchema = z
  .object({
    name: z.string().trim().min(1, "Workflow name cannot be empty").max(120).optional(),
    description: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
    nodes: z.array(workflowNodeSchema).optional(),
    edges: z.array(workflowEdgeSchema).optional(),
  })
  .refine(
    (data) => Object.values(data).some((val) => val !== undefined),
    { message: "At least one field must be provided for update" }
  );

export type WorkflowIdParam = z.infer<typeof workflowIdParamSchema>;
export type ListWorkflowsQuery = z.infer<typeof listWorkflowsQuerySchema>;
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type ReplaceWorkflowInput = z.infer<typeof replaceWorkflowSchema>;
export type PatchWorkflowInput = z.infer<typeof patchWorkflowSchema>;