import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type ExecutionStatus = "running" | "success" | "failed";
export type NodeLogStatus = "success" | "failed";

export interface INodeLog {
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

export interface IExecution extends Document {
  orgId: Types.ObjectId;
  workflowId: Types.ObjectId;
  status: ExecutionStatus;
  triggerPayload: unknown;
  nodeLogs: INodeLog[];
  error?: string;
  startedAt: Date;
  finishedAt?: Date;
  durationMs?: number;
  createdAt: Date;
  updatedAt: Date;
}

const NodeLogSchema = new Schema<INodeLog>(
  {
    nodeId: {
      type: String,
      required: true,
    },
    nodeType: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["success", "failed"],
      required: true,
    },
    input: {
      type: Schema.Types.Mixed,
    },
    output: {
      type: Schema.Types.Mixed,
    },
    error: {
      type: String,
    },
    startedAt: {
      type: Date,
      required: true,
    },
    finishedAt: {
      type: Date,
      required: true,
    },
    durationMs: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const ExecutionSchema = new Schema<IExecution>(
  {
    orgId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    workflowId: {
      type: Schema.Types.ObjectId,
      ref: "Workflow",
      required: true,
    },
    status: {
      type: String,
      enum: ["running", "success", "failed"],
      default: "running",
      required: true,
    },
    triggerPayload: {
      type: Schema.Types.Mixed,
    },
    nodeLogs: {
      type: [NodeLogSchema],
      default: [],
    },
    error: {
      type: String,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    finishedAt: {
      type: Date,
    },
    durationMs: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

ExecutionSchema.index({ orgId: 1, createdAt: -1 });
ExecutionSchema.index({ orgId: 1, workflowId: 1, createdAt: -1 });

export const Execution: Model<IExecution> =
  mongoose.models.Execution ||
  mongoose.model<IExecution>("Execution", ExecutionSchema);

export default Execution;