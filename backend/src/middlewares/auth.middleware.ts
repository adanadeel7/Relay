import type { RequestHandler } from "express";
import { AppError } from "../errors/AppErrors";
import { verifyAccessToken } from "../libs/token";
import { User } from "../models/user.models";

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
