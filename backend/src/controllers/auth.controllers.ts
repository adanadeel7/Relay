import { User } from "../models/user.models";
import { Request,Response } from "express";

import { registerSchema,
    loginSchema,
  forgotPasswordSchema,
  resendVerificationSchema,
  verifyEmailSchema,
  resetPasswordSchema
 } from "../schemas/auth.schema";
import jwt from "jsonwebtoken";
import crypto from "crypto";


function getJwtAccessSecret() { 
   const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET is not defined in environment variables");
  }
  return secret;
}


function getEmailVerifySecret(): string {
  if (process.env.JWT_VERIFY_SECRET) {
    return process.env.JWT_VERIFY_SECRET;
  }
  return crypto
    .createHmac("sha256", getJwtAccessSecret())
    .update("question-bank:email-verify:v1")
    .digest("hex");
}

function getAppURL(): string {
  return (process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
