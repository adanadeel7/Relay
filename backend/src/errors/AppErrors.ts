export interface ErrorDetail { 
    field?: string; 
    message : string; 
}


export class AppError extends Error { 
    public readonly statusCode : number; 
    public readonly code : string; 
    public readonly isOperational: boolean;
  public readonly details?: ErrorDetail[] | Record<string, unknown>;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: ErrorDetail[] | Record<string, unknown>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}