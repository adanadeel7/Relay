import { Router, Request, Response } from "express";
import { Types } from "mongoose";
import { Workflow } from "../models/Workflow.models";
import { runWorkflow } from "../engine/runner";
import { AppError } from "../errors/AppErrors";

const router = Router();

router.post("/:workflowId", async (req: Request, res: Response) => {
  const rawWorkflowId = req.params.workflowId;
  const workflowId = Array.isArray(rawWorkflowId)
    ? rawWorkflowId[0]
    : rawWorkflowId;

  if (!workflowId || !Types.ObjectId.isValid(workflowId)) {
    throw new AppError("Invalid workflowId parameter.", 400, "INVALID_WORKFLOW_ID");
  }

  const workflow = await Workflow.findById(workflowId).lean();
  if (!workflow) {
    throw new AppError("Workflow not found.", 404, "WORKFLOW_NOT_FOUND");
  }

  if (!workflow.isActive) {
    throw new AppError("Workflow is not active.", 400, "WORKFLOW_INACTIVE");
  }

  const execution = await runWorkflow(workflow, req.body);

  return res.status(200).json({
    executionId: execution._id,
    status: execution.status,
    nodeLogs: execution.nodeLogs,
  });
});

export default router;
