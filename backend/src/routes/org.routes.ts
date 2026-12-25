import { Router } from "express";
import { requireAuth, requireOrg } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createOrgSchema } from "../schemas/org.schema";
import {
  listMyOrgsHandler,
  createOrgHandler,
  listOrgMembersHandler,
} from "../controllers/org.controllers";

const orgRouter = Router();

orgRouter.get("/", requireAuth, listMyOrgsHandler);
orgRouter.post(
  "/",
  requireAuth,
  validate({ body: createOrgSchema }),
  createOrgHandler
);
orgRouter.get("/:orgId/members", requireAuth, requireOrg, listOrgMembersHandler);

export default orgRouter;