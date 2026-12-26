import { Router, Request, Response } from "express";
import { Types } from "mongoose";
import Execution, { ExecutionStatus } from "../models/Execution.models";
import {
  requireAuth,
  requireOrg,
  type OrgContext,
} from "../middlewares/auth.middleware";
import { AppError } from "../errors/AppErrors";

const router = Router();

const VALID_STATUSES = new Set<ExecutionStatus>([
  "running",
  "success",
  "failed",
]);

router.use(requireAuth, requireOrg);

router.get("/", async (req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { workflowId, status } = req.query;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(String(req.query.limit ?? "20"), 10) || 20),
  );
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { orgId };

  if (workflowId !== undefined) {
    const wfId = String(workflowId);
    if (!Types.ObjectId.isValid(wfId)) {
      throw new AppError(
        "Query parameter 'workflowId' must be a valid ObjectId.",
        400,
        "INVALID_WORKFLOW_ID",
      );
    }
    filter.workflowId = new Types.ObjectId(wfId);
  }

  if (status !== undefined) {
    const st = String(status) as ExecutionStatus;
    if (!VALID_STATUSES.has(st)) {
      throw new AppError(
        "Query parameter 'status' must be one of: running, success, failed.",
        400,
        "INVALID_STATUS",
      );
    }
    filter.status = st;
  }

  const [executions, total] = await Promise.all([
    Execution.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-nodeLogs")
      .lean(),
    Execution.countDocuments(filter),
  ]);

  return res.status(200).json({
    data: executions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

router.get("/:id", async (req: Request, res: Response) => {
  const rawId = req.params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const { orgId } = res.locals.org as OrgContext;

  if (!id || !Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid execution id parameter.", 400, "INVALID_EXECUTION_ID");
  }

  const execution = await Execution.findOne({ _id: id, orgId }).lean();
  if (!execution) {
    throw new AppError("Execution not found.", 404, "EXECUTION_NOT_FOUND");
  }

  return res.status(200).json({ data: execution });
});

export default router;
