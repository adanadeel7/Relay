import { User } from "../models/user.models";
import { Request, Response } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Organization } from "../models/Organization.models";
import { Membership } from "../models/Membership.models";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../schemas/auth.schema";
import { AppError } from "../errors/AppErrors";
import { hashPassword, checkPassword } from "../libs/hash";
import { sendEmail } from "../libs/nodemailer";
import {
  createAccessToken,
  createRefreshToken,
  verifyRefreshToken,
} from "../libs/token";
import type { AuthContext } from "../middlewares/auth.middleware";

const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6/7e2xQ4a1b5Y9yR8V7n8W0kY6K1q2e";

const emailCooldowns = new Map<string, number>();
const EMAIL_COOLDOWN_MS = 60 * 1000;

function isEmailOnCooldown(key: string): boolean {
  const now = Date.now();
  const expiresAt = emailCooldowns.get(key);
  if (expiresAt && expiresAt > now) {
    return true;
  }
  emailCooldowns.set(key, now + EMAIL_COOLDOWN_MS);
  return false;
}

function generateOrgSlug(name: string): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "workspace";

  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base}-${suffix}`;
}

function getRefreshCookieOptions() {
  const isProd =
    process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
  const sameSiteEnv = process.env.COOKIE_SAME_SITE as
    | "lax"
    | "none"
    | "strict"
    | undefined;
  const sameSite = sameSiteEnv ?? (isProd ? "none" : "lax");
  return {
    httpOnly: true,
    secure: isProd || sameSite === "none",
    sameSite,
    path: "/",
  };
}

function getJwtAccessSecret(): string {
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

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function formatUser(user: {
  id: string;
  name: string;
  email: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    twoFactorEnabled: user.twoFactorEnabled,
  };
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

  const org = await Organization.create({
    name: `${name}'s Workspace`,
    slug: generateOrgSlug(name),
    author: newlyCreatedUser._id,
  });

  await Membership.create({
    userId: newlyCreatedUser._id,
    orgId: org._id,
    role: "owner",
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

async function verifyEmailHandler(_req: Request, res: Response) {
  const { token } =
    res.locals.validated.body as z.infer<typeof verifyEmailSchema>;

  const payload = jwt.verify(token, getEmailVerifySecret(), {
    algorithms: ["HS256"],
  }) as { sub: string; purpose?: string };

  if (payload.purpose !== "email-verify") {
    throw new AppError("Invalid verification token", 400, "INVALID_TOKEN");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError("Invalid verification token", 400, "INVALID_TOKEN");
  }

  if (!user.isEmailVerified) {
    user.isEmailVerified = true;
    await user.save();
  }

  return res.status(200).json({ message: "Email verified successfully" });
}

async function resendVerificationHandler(_req: Request, res: Response) {
  const { email } =
    res.locals.validated.body as z.infer<typeof resendVerificationSchema>;

  const normalizedEmail = email.toLowerCase().trim();
  const genericMessage =
    "If an unverified account with this email exists, a verification link has been sent.";

  if (isEmailOnCooldown(`verify:${normalizedEmail}`)) {
    return res.status(200).json({ message: genericMessage });
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (user && !user.isEmailVerified) {
    await sendVerificationEmail(user.email, user.id);
  }

  return res.status(200).json({ message: genericMessage });
}

async function loginHandler(_req: Request, res: Response) {
  const { email, password } =
    res.locals.validated.body as z.infer<typeof loginSchema>;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !user.password) {
    await checkPassword(password, DUMMY_BCRYPT_HASH);
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  const ok = await checkPassword(password, user.password);
  if (!ok) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      "Please verify your email before logging in",
      403,
      "EMAIL_NOT_VERIFIED",
    );
  }

  const accessToken = createAccessToken(user.id, Number(user.tokenVersion));
  const refreshToken = createRefreshToken(user.id, Number(user.tokenVersion));

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie("refreshToken", refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.status(200).json({
    message: "Login success",
    accessToken,
    user: formatUser(user),
  });
}

async function refreshHandler(req: Request, res: Response) {
  const token = (req.cookies?.refreshToken as string | undefined) || undefined;

  if (!token) {
    throw new AppError(
      "Refresh token missing",
      401,
      "REFRESH_TOKEN_MISSING",
    );
  }

  const payload = verifyRefreshToken(token);
  const user = await User.findById(payload.sub);

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    res.clearCookie("refreshToken", getRefreshCookieOptions());
    throw new AppError(
      "Refresh token invalidated",
      401,
      "REFRESH_TOKEN_INVALIDATED",
    );
  }

  const presentedHash = hashToken(token);

  if (
    !user.refreshTokenHash ||
    !safeEqualString(user.refreshTokenHash, presentedHash)
  ) {
    if (user.refreshTokenHash) {
      user.tokenVersion = Number(user.tokenVersion) + 1;
      user.refreshTokenHash = undefined;
      await user.save();
    }
    res.clearCookie("refreshToken", getRefreshCookieOptions());
    throw new AppError(
      "Refresh token invalidated. Please log in again.",
      401,
      "TOKEN_REUSE_DETECTED",
    );
  }

  const newAccessToken = createAccessToken(user.id, Number(user.tokenVersion));
  const newRefreshToken = createRefreshToken(
    user.id,
    Number(user.tokenVersion),
  );

  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  res.cookie("refreshToken", newRefreshToken, {
    ...getRefreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.status(200).json({
    message: "Token refreshed",
    accessToken: newAccessToken,
    user: formatUser(user),
  });
}

async function logoutHandler(req: Request, res: Response) {
  const token = (req.cookies?.refreshToken as string | undefined) || undefined;

  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.findByIdAndUpdate(payload.sub, {
        $unset: { refreshTokenHash: 1 },
        $inc: { tokenVersion: 1 },
      });
    } catch {
      // Token may already be expired or invalid; still clear cookie below.
    }
  }

  res.clearCookie("refreshToken", getRefreshCookieOptions());
  return res.status(200).json({ message: "Logged out successfully" });
}

async function forgotPasswordHandler(_req: Request, res: Response) {
  const { email } =
    res.locals.validated.body as z.infer<typeof forgotPasswordSchema>;

  const normalizedEmail = email.toLowerCase().trim();
  const genericMessage =
    "If an account with this email exists, we will send you a reset link.";

  if (isEmailOnCooldown(`reset:${normalizedEmail}`)) {
    return res.status(200).json({ message: genericMessage });
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    return res.status(200).json({ message: genericMessage });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  user.resetPassword = tokenHash;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

  await user.save();

  const resetUrl = `${getAppURL()}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

  await sendEmail(
    user.email,
    "Reset Your Password",
    `<p>You requested a password reset. Click the link below to reset your password:</p>
     <p><a href="${resetUrl}">${resetUrl}</a></p>`,
  );

  return res.status(200).json({ message: genericMessage });
}

async function resetPasswordHandler(_req: Request, res: Response) {
  const { token, password } =
    res.locals.validated.body as z.infer<typeof resetPasswordSchema>;

  const tokenHash = hashToken(token);

  const user = await User.findOne({
    resetPassword: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new AppError(
      "Invalid or expired token",
      400,
      "INVALID_RESET_TOKEN",
    );
  }

  user.password = await hashPassword(password);
  user.set("resetPassword", undefined);
  user.set("resetPasswordExpires", undefined);
  user.set("refreshTokenHash", undefined);
  user.tokenVersion = Number(user.tokenVersion) + 1;

  await user.save();
  res.clearCookie("refreshToken", getRefreshCookieOptions());

  return res.status(200).json({
    message: "Password reset successfully",
  });
}

async function meHandler(_req: Request, res: Response) {
  const { userId } = res.locals.auth as AuthContext;
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return res.status(200).json({
    user: formatUser(user),
  });
}

export {
  registerHandler,
  verifyEmailHandler,
  resendVerificationHandler,
  loginHandler,
  refreshHandler,
  logoutHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
  meHandler,
};
