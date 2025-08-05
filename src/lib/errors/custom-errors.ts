import { ErrorCodes } from "../types/api";
import { StatusCodes } from "http-status-codes";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCodes;
  public readonly isOperational: boolean;
  public readonly details?: any;
  constructor(
    message: string,
    statusCode: number,
    code: ErrorCodes,
    isOperational = true,
    details?: any
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, ErrorCodes.VALIDATION_ERROR, true, details);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 500, ErrorCodes.DATABASE_ERROR, true, details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication failed") {
    super(message, 401, ErrorCodes.AUTHENTICATION_ERROR);
  }
}
export class AlreadyExistsError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, ErrorCodes.CONFLICT_ERROR);
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "Access denied") {
    super(message, 403, ErrorCodes.AUTHORIZATION_ERROR);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, ErrorCodes.NOT_FOUND);
  }
}
export class BadRequestError extends AppError {
  constructor(message = "Bad request") {
    super(message, 400, ErrorCodes.BAD_REQUEST);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Rate limit exceeded") {
    super(message, 429, ErrorCodes.RATE_LIMIT_EXCEEDED);
  }
}
