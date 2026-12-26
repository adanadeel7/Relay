import { Request, Response } from "express";
import { Workflow, IWorkflow } from "../models/Workflow.models";
import {
  WorkflowIdParam,
  ListWorkflowsQuery,
  CreateWorkflowInput,
  ReplaceWorkflowInput,
  PatchWorkflowInput,
} from "../schemas/workflow.schema";
import { AppError } from "../errors/AppErrors";
import type { AuthContext, OrgContext } from "../middlewares/auth.middleware";

const escapeRegex = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listWorkflowsHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { page, limit, isActive, search } =
    res.locals.validated.query as ListWorkflowsQuery;

  const filter: Record<string, unknown> = { orgId };

  if (isActive !== undefined) {
    filter.isActive = isActive;
  }

  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: "i" };
  }

  const skip = (page - 1) * limit;

  const [workflows, total] = await Promise.all([
    Workflow.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<IWorkflow[]>(),
    Workflow.countDocuments(filter),
  ]);

  return res.status(200).json({
    data: workflows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getWorkflowHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as WorkflowIdParam;

  const workflow = await Workflow.findOne({ _id: id, orgId }).lean();

  if (!workflow) {
    throw new AppError("Workflow not found", 404, "WORKFLOW_NOT_FOUND");
  }

  return res.status(200).json({ data: workflow });
};

export const createWorkflowHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { userId } = res.locals.auth as AuthContext;
  const { name, description, isActive, nodes, edges } =
    res.locals.validated.body as CreateWorkflowInput;

  const workflow = await Workflow.create({
    orgId,
    createdBy: userId,
    name,
    description,
    isActive,
    nodes,
    edges,
  });

  return res.status(201).json({ data: workflow });
};

export const replaceWorkflowHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as WorkflowIdParam;
  const { name, description, isActive, nodes, edges } =
    res.locals.validated.body as ReplaceWorkflowInput;

  const workflow = await Workflow.findOneAndUpdate(
    { _id: id, orgId },
    {
      $set: {
        name,
        description,
        isActive,
        nodes,
        edges,
      },
    },
    { new: true, runValidators: true },
  ).lean();

  if (!workflow) {
    throw new AppError("Workflow not found", 404, "WORKFLOW_NOT_FOUND");
  }

  return res.status(200).json({ data: workflow });
};

export const patchWorkflowHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as WorkflowIdParam;
  const updates = res.locals.validated.body as PatchWorkflowInput;

  const workflow = await Workflow.findOneAndUpdate(
    { _id: id, orgId },
    { $set: updates },
    { new: true, runValidators: true },
  ).lean();

  if (!workflow) {
    throw new AppError("Workflow not found", 404, "WORKFLOW_NOT_FOUND");
  }

  return res.status(200).json({ data: workflow });
};

export const deleteWorkflowHandler = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as WorkflowIdParam;

  const workflow = await Workflow.findOneAndDelete({ _id: id, orgId }).lean();

  if (!workflow) {
    throw new AppError("Workflow not found", 404, "WORKFLOW_NOT_FOUND");
  }

  return res.status(200).json({
    message: "Workflow deleted successfully",
    data: { id: workflow._id },
  });
};
