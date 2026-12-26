// src/routes/workflow.routes.ts
import { Router } from "express";
import {
  requireAuth,
  requireOrg,
  requireRole,
} from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  workflowIdParamSchema,
  listWorkflowsQuerySchema,
  createWorkflowSchema,
  replaceWorkflowSchema,
  patchWorkflowSchema,
} from "../schemas/workflow.schema";
import {
  listWorkflowsHandler,
  getWorkflowHandler,
  createWorkflowHandler,
  replaceWorkflowHandler,
  patchWorkflowHandler,
  deleteWorkflowHandler,
} from "../controllers/workflow.controllers";

export const workflowRouter = Router();

workflowRouter.use(requireAuth, requireOrg);

workflowRouter.get(
  "/",
  validate({ query: listWorkflowsQuerySchema }),
  listWorkflowsHandler
);

workflowRouter.get(
  "/:id",
  validate({ params: workflowIdParamSchema }),
  getWorkflowHandler
);

workflowRouter.post(
  "/",
  validate({ body: createWorkflowSchema }),
  createWorkflowHandler
);

workflowRouter.put(
  "/:id",
  validate({ params: workflowIdParamSchema, body: replaceWorkflowSchema }),
  replaceWorkflowHandler
);

workflowRouter.patch(
  "/:id",
  validate({ params: workflowIdParamSchema, body: patchWorkflowSchema }),
  patchWorkflowHandler
);

workflowRouter.delete(
  "/:id",
  requireRole("owner", "admin"),
  validate({ params: workflowIdParamSchema }),
  deleteWorkflowHandler
);