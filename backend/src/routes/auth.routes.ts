import express from "express";
import { validate } from "../middlewares/validate.middleware";
import { requireAuth } from "../middlewares/auth.middleware";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../schemas/auth.schema";
import {
  forgotPasswordHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
  resendVerificationHandler,
  resetPasswordHandler,
  verifyEmailHandler,
} from "../controllers/auth.controllers";

const authRouter = express.Router();

authRouter.post("/register", validate({ body: registerSchema }), registerHandler);
authRouter.post(
  "/verify-email",
  validate({ body: verifyEmailSchema }),
  verifyEmailHandler,
);
authRouter.post(
  "/resend-verification",
  validate({ body: resendVerificationSchema }),
  resendVerificationHandler,
);
authRouter.post("/login", validate({ body: loginSchema }), loginHandler);
authRouter.post("/refresh", refreshHandler);
authRouter.post("/logout", logoutHandler);
authRouter.post(
  "/forgot-password",
  validate({ body: forgotPasswordSchema }),
  forgotPasswordHandler,
);
authRouter.post(
  "/reset-password",
  validate({ body: resetPasswordSchema }),
  resetPasswordHandler,
);
authRouter.get("/me", requireAuth, meHandler);

export default authRouter;
