import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { AppError } from "../errors/AppErrors";

interface NormalizedErrorResponse { 
  status : 'error'; 
  code : string; 
  message : string; 
  details?: unknown; 
  stack?: string;
}


type MongoDuplicateKeyError = {
  code: number;
  keyValue?: Record<string, unknown>;
};

function isMongoDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return (err as { code?: unknown } | null)?.code === 11000;
}

function isJwtError(err: unknown): err is Error {
  return (
    err instanceof Error &&
    (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
  )
}


const errorHandler : ErrorRequestHandler = (err, _req, res, next) => { 
  const header = res.headersSent
  if (header) { 
    next(err) 
    return 
  }
  let statusCode = 500 
  let code = 'INTERNAL_SERVER_ERROR'
  let message = 'Something went wrong. Please try again later'
  let details: unknown = undefined


  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  }

  else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  }

  else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path}: ${String(err.value)}`;
  }

  else if (isMongoDuplicateKeyError(err)) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const fields = err.keyValue ? Object.keys(err.keyValue) : [];
    const fieldName = fields[0] ?? 'field';
    message = `A record with that ${fieldName} already exists.`;
    details = err.keyValue;
  }
  
  else if (isJwtError(err)) {
    statusCode = 401;
    if (err.name === 'TokenExpiredError') {
      code = 'TOKEN_EXPIRED';
      message = 'Your session has expired. Please log in again.';
    } else {
      code = 'INVALID_TOKEN';
      message = 'Invalid authentication token.';
    }
  }

  else {
    console.error('[UNHANDLED ERROR]:', err);
  }

  const responseBody: NormalizedErrorResponse = {
    status: 'error',
    code,
    message,
  };

  if (details !== undefined) {
    responseBody.details = details;
  }

  if (process.env.NODE_ENV === 'development' && err instanceof Error) {
    responseBody.stack = err.stack;
  }
  res.status(statusCode).json(responseBody);
}


export default errorHandler