import type { RequestHandler } from "express";
import mongoose from "mongoose";
import { AppError } from "../errors/AppErrors";
import { verifyAccessToken } from "../libs/token";
import { User } from "../models/user.models";
import { Membership } from "../models/Membership.models";


export type Role = "owner" | "admin" | "member";

export interface OrgContext {
  orgId: string;
  role: Role;
}

export interface AuthContext {
  userId: string;
  tokenVersion: number;
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub).select("tokenVersion");

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    throw new AppError(
      "Session is no longer valid. Please log in again.",
      401,
      "TOKEN_INVALIDATED",
    );
  }

  res.locals.auth = {
    userId: payload.sub,
    tokenVersion: payload.tokenVersion,
  } satisfies AuthContext;

  next();
};

function extractOrgId(
  paramValue: string | string[] | undefined,
  headerValue: string | string[] | undefined,
): string | null {
  const param = Array.isArray(paramValue) ? paramValue[0] : paramValue;
  const header = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const raw = param ?? header;

  if (typeof raw !== "string") return null;

  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const requireOrg: RequestHandler = async (req, res, next) => {
  const orgId = extractOrgId(req.params.orgId, req.headers["x-org-id"]);

  if (!orgId) {
    throw new AppError("Organization ID is required", 400, "ORG_ID_REQUIRED");
  }

  if (!mongoose.isValidObjectId(orgId)) {
    throw new AppError("Invalid organization ID", 400, "INVALID_ORG_ID");
  }

  const userId = res.locals.auth?.userId;
  if (!userId) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const membership = await Membership.findOne({ userId, orgId })
    .select("role")
    .lean();

  if (!membership) {
    throw new AppError(
      "You do not have access to this organization",
      403,
      "ORG_ACCESS_DENIED",
    );
  }

  res.locals.org = {
    orgId,
    role: membership.role,
  } satisfies OrgContext;

  next();
};

export function requireRole(...allowedRoles: Role[]): RequestHandler {
  return (_req, res, next) => {
    const org = res.locals.org as OrgContext | undefined;

    if (!org || !allowedRoles.includes(org.role)) {
      throw new AppError(
        "Insufficient permissions for this action",
        403,
        "INSUFFICIENT_ROLE",
      );
    }

    next();
  };
}