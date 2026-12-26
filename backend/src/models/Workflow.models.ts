import { Schema, model, Types, HydratedDocument } from "mongoose";

export interface IWorkflowNodePosition {
  x: number;
  y: number;
} 

export interface IWorkflowNode {
  id: string;
  type: string;
  position: IWorkflowNodePosition;
  data: Record<string, unknown>;
}

export interface IWorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}


export interface IWorkflow {
  orgId: Types.ObjectId;
  createdBy: Types.ObjectId;
  name: string;
  description: string;
  isActive: boolean;
  nodes: IWorkflowNode[];
  edges: IWorkflowEdge[];
  createdAt: Date;
  updatedAt: Date;
}

export type WorkflowDocument = HydratedDocument<IWorkflow>;

const workflowNodeSchema = new Schema<IWorkflowNode>(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    position: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
    data: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const workflowEdgeSchema = new Schema<IWorkflowEdge>(
  {
    id: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      required: true,
    },
    target: {
      type: String,
      required: true,
    },
    sourceHandle: {
      type: String,
      default: null,
    },
    targetHandle: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const workflowSchema = new Schema<IWorkflow>(
  {
    orgId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    nodes: {
      type: [workflowNodeSchema],
      default: [],
    },
    edges: {
      type: [workflowEdgeSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

workflowSchema.index({ orgId: 1, updatedAt: -1 });

export const Workflow = model<IWorkflow>("Workflow", workflowSchema);