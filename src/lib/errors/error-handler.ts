// import { NextResponse } from "next/server";
// import { ZodError } from "zod";
// import { AppError, ValidationError } from "./custom-errors";
// import { type ApiResponse, ErrorCodes } from "@/lib/types/api";

// export function handleApiError(error: unknown): NextResponse<ApiResponse> {
//   // logger.error("API Error:", error);

//   // Handle Zod validation errors
//   if (error instanceof ZodError) {
//     const validationError = new ValidationError(
//       "Validation failed",
//       error.issues.map((err) => ({
//         field: err.path.join("."),
//         message: err.message,
//         code: err.code,
//       }))
//     );
//     return createErrorResponse(validationError);
//   }

//   // Handle custom app errors
//   if (error instanceof AppError) {
//     return createErrorResponse(error);
//   }

//   // Handle MongoDB errors
//   if (error && typeof error === "object" && "code" in error) {
//     const mongoError = error as any;

//     // Duplicate key error
//     if (mongoError.code === 11000) {
//       const field = Object.keys(mongoError.keyPattern || {})[0] || "field";
//       return createErrorResponse(
//         new ValidationError(`${field} already exists`, {
//           field,
//           value: mongoError.keyValue?.[field],
//         })
//       );
//     }
//   }

//   // Handle unexpected errors
//   const unexpectedError = new AppError(
//     process.env.NODE_ENV === "production"
//       ? "Internal server error"
//       : (error as Error)?.message || "Unknown error",
//     500,
//     ErrorCodes.INTERNAL_SERVER_ERROR,
//     false
//   );

//   return createErrorResponse(unexpectedError);
// }

// function createErrorResponse(error: AppError): NextResponse<ApiResponse> {
//   const response: ApiResponse = {
//     success: false,
//     error: {
//       message: error.message,
//       code: error.code,
//       ...(error.details && { details: error.details }),
//     },
//     timestamp: new Date().toISOString(),
//   };

//   return NextResponse.json(response, { status: error.statusCode });
// }

// export function createSuccessResponse<T>(
//   data: T,
//   statusCode = 200
// ): NextResponse<ApiResponse<T>> {
//   const response: ApiResponse<T> = {
//     success: true,
//     data,
//     timestamp: new Date().toISOString(),
//   };

//   return NextResponse.json(response, { status: statusCode });
// }

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, ValidationError } from "./custom-errors";
import { type ApiResponse, ErrorCodes } from "@/lib/types/api";

type MongoDuplicateError = {
  code: number;
  keyPattern?: Record<string, any>;
  keyValue?: Record<string, any>;
};

export function handleApiError(error: unknown): NextResponse<ApiResponse> {
  // Log errors outside development. Refused or invalid requests (4xx) are
  // routine, e.g. staff without a permission opening a page, so they get one
  // line instead of a full stack trace.
  if (process.env.NODE_ENV !== "development") {
    if (error instanceof AppError && error.statusCode < 500) {
      console.warn(`API ${error.statusCode}: ${error.message}`);
    } else if (error instanceof ZodError) {
      console.warn(`API 400: validation failed (${error.issues.length} issues)`);
    } else {
      console.error("API Error:", error);
    }
  }

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    const validationError = new ValidationError(
      "Validation failed",
      error.issues.map((err) => ({
        field: err.path.join("."),
        message: err.message,
        code: err.code,
      }))
    );
    return createErrorResponse(validationError);
  }

  // Handle custom AppError
  if (error instanceof AppError) {
    return createErrorResponse(error);
  }

  // Handle MongoDB duplicate key error
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    (error as MongoDuplicateError).code === 11000
  ) {
    const mongoError = error as MongoDuplicateError;
    const field = Object.keys(mongoError.keyPattern || {})[0] || "field";
    const value = mongoError.keyValue?.[field];

    return createErrorResponse(
      new ValidationError(`${field} already exists`, { field, value })
    );
  }

  // Fallback: unexpected error
  const unexpectedError = new AppError(
    process.env.NODE_ENV === "production"
      ? "Internal server error"
      : (error as Error)?.message || "Unknown error",
    500,
    ErrorCodes.INTERNAL_SERVER_ERROR,
    false
  );

  return createErrorResponse(unexpectedError);
}

function createErrorResponse(error: AppError): NextResponse<ApiResponse> {
  const response: ApiResponse = {
    success: false,
    error: {
      message: error.message,
      code: error.code,
      ...(error.details && { details: error.details }),
    },
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response, { status: error.statusCode });
}

export function createSuccessResponse<T>(
  data: T,
  statusCode = 200,
  message?: string
): NextResponse<ApiResponse<T>> {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response, { status: statusCode });
}
