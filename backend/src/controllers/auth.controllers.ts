import { User } from "../models/user.models";
import { Request, Response } from "express";
import { z } from "zod";

import {
  registerSchema,
  resendVerificationSchema,
} from "../schemas/auth.schema";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { hashPassword } from "../libs/hash";
import { sendEmail } from "../libs/nodemailer";

function getJwtAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error(
      "JWT_ACCESS_SECRET is not defined in environment variables",
    );
  }
  return secret;
}

function getEmailVerifySecret(): string {
  if (process.env.JWT_VERIFY_SECRET) {
    return process.env.JWT_VERIFY_SECRET;
  }
  return crypto
    .createHmac("sha256", getJwtAccessSecret())
    .update("relay:email-verify:v1")
    .digest("hex");
}

function getAppURL(): string {
  return (process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createVerifyUrl(userId: string): string {
  const verifyToken = jwt.sign(
    {
      sub: userId,
      purpose: "email-verify",
    },
    getEmailVerifySecret(),
    {
      expiresIn: "1d",
      algorithm: "HS256",
    },
  );
  return `${getAppURL()}/auth/verify-email?token=${encodeURIComponent(verifyToken)}`;
}

async function sendVerificationEmail(
  email: string,
  userId: string,
): Promise<void> {
  const verifyUrl = createVerifyUrl(userId);
  await sendEmail(
    email,
    "Verify your email",
    `<p>Please verify your email by clicking this link:</p>
     <p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
  );
}

async function registerHandler(_req: Request, res: Response) {
  const { name, email, password } =
    res.locals.validated.body as z.infer<typeof registerSchema>;
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    await hashPassword(password);
    return res.status(201).json({
      message:
        "If this email is eligible, a verification link has been sent.",
    });
  }

  const passwordHash = await hashPassword(password);
  const newlyCreatedUser = await User.create({
    name,
    email: normalizedEmail,
    password: passwordHash,
    isEmailVerified: false,
    twoFactorEnabled: false,
  });

  try {
    await sendVerificationEmail(newlyCreatedUser.email, newlyCreatedUser.id);
  } catch (emailError) {
    console.error("Failed to send verification email:", emailError);
  }

  return res.status(201).json({
    message: "If this email is eligible, a verification link has been sent.",
  });
}

async function resendVerifcationHandler(_req: Request, res: Response) {
  const { email } =
    res.locals.validated.body as z.infer<typeof resendVerificationSchema>;

  const normalizedEmail = email.toLowerCase().trim();
  const genericMessage =
    "If an unverified account with this email exists, a verification link has been sent.";

  const user = await User.findOne({ email: normalizedEmail });

  if (user && !user.isEmailVerified) {
    await sendVerificationEmail(user.email, user.id);
  }

  return res.status(200).json({ message: genericMessage });
}




export {
  registerHandler,resendVerifcationHandler
}