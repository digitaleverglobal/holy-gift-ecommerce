export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message: string;
    code: string;
    details?: any;
  };
  timestamp: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// export enum ErrorCodes {
//   VALIDATION_ERROR = "VALIDATION_ERROR",
//   DATABASE_ERROR = "DATABASE_ERROR",
//   AUTHENTICATION_ERROR = "AUTHENTICATION_ERROR",
//   AUTHORIZATION_ERROR = "AUTHORIZATION_ERROR",
//   NOT_FOUND = "NOT_FOUND",
//   INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
//   RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
//   BAD_REQUEST = "BAD_REQUEST",
// }

export enum ErrorCodes {
  CONFLICT_ERROR = 409,
  VALIDATION_ERROR = 400, // Bad Request
  DATABASE_ERROR = 500, // Internal Server Error
  AUTHENTICATION_ERROR = 401, // Unauthorized
  AUTHORIZATION_ERROR = 403, // Forbidden
  NOT_FOUND = 404, // Not Found
  INTERNAL_SERVER_ERROR = 500, // Internal Server Error
  RATE_LIMIT_EXCEEDED = 429, // Too Many Requests
  BAD_REQUEST = 400, // Bad Request
}
