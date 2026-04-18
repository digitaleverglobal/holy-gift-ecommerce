import type { NextRequest } from "next/server";
import { z } from "zod";
import { ValidationError } from "@/lib/errors/custom-errors";

export async function validateRequestBody<T>(
  request: NextRequest,
  schema: z.ZodSchema<T>
): Promise<T> {
  try {
    const body = await request.json();
    // console.log("Request body:", body);
    return schema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid request body", error.issues);
    }
    throw new ValidationError("Invalid JSON in request body");
  }
}

export function validateSearchParams<T>(
  searchParams: URLSearchParams,
  schema: z.ZodSchema<T>
): T {
  try {
    const params = Object.fromEntries(searchParams.entries());
    return schema.parse(params);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid query parameters", error.issues);
    }
    throw new ValidationError("Invalid query parameters");
  }
}

export function validatePathParams<T>(
  params: Record<string, string | string[]>,
  schema: z.ZodSchema<T>
): T {
  try {
    return schema.parse(params);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid path parameters", error.issues);
    }
    throw new ValidationError("Invalid path parameters");
  }
}
