import { Router } from "express";
import {
  listCredentials,
  createCredential,
  updateCredential,
  deleteCredential,
} from "../controllers/credential.controller";
import {
  requireAuth,
  requireOrg,
  requireRole,
} from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createCredentialSchema,
  credentialIdParamSchema,
  updateCredentialSchema,
} from "../schemas/credentials.schema";

const router = Router();

router.use(requireAuth, requireOrg);

router.get("/", listCredentials);
router.post(
  "/",
  validate({ body: createCredentialSchema }),
  createCredential,
);
router.patch(
  "/:id",
  validate({ params: credentialIdParamSchema, body: updateCredentialSchema }),
  updateCredential,
);
router.delete(
  "/:id",
  requireRole("owner", "admin"),
  validate({ params: credentialIdParamSchema }),
  deleteCredential,
);

export default router;
