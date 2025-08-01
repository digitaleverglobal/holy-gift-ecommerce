import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import {
  AuthenticationError,
  AuthorizationError,
} from "@/lib/errors/custom-errors";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

export async function authenticateRequest(
  request: NextRequest
): Promise<AuthenticatedUser> {
  const authHeader = request.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AuthenticationError("Missing or invalid authorization header");
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    return {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (error) {
    throw new AuthenticationError("Invalid or expired token");
  }
}

export function requireRole(
  user: AuthenticatedUser,
  requiredRole: string
): void {
  if (user.role !== requiredRole && user.role !== "admin") {
    throw new AuthorizationError(
      `Access denied. Required role: ${requiredRole}`
    );
  }
}
