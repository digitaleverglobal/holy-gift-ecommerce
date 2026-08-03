import { NextResponse } from "next/server";
import { isSafeModeActive } from "./safeModeCheck";

/**
 * Wraps a data promise with safe mode check
 * If safe mode is active, returns empty fallback value instead of actual data
 * @param dataPromise - Promise that resolves to actual data
 * @param fallbackEmptyValue - Empty value to return when safe mode is active
 * @returns NextResponse with either empty data or actual data
 */
export async function withSafeModeCheck<T>(
  dataPromise: Promise<T>,
  fallbackEmptyValue: T
): Promise<NextResponse> {
  const safeModeActive = await isSafeModeActive();

  if (safeModeActive) {
    // Return empty data - no error indication
    return NextResponse.json({
      success: true,
      data: fallbackEmptyValue,
    });
  }

  // Safe mode off - return actual data
  const data = await dataPromise;
  return NextResponse.json({
    success: true,
    data,
  });
}

/**
 * Specialized wrapper for array responses
 * Returns empty array when safe mode is active
 * @param dataPromise - Promise that resolves to array of data
 * @returns NextResponse with either empty array or actual data
 */
export async function withSafeModeCheckArray<T>(
  dataPromise: Promise<T[]>
): Promise<NextResponse> {
  return withSafeModeCheck(dataPromise, [] as T[]);
}

/**
 * Specialized wrapper for paginated responses
 * Returns empty data with pagination structure when safe mode is active
 * @param dataPromise - Promise that resolves to data with optional pagination
 * @param fallbackData - Empty data value when safe mode is active
 * @returns NextResponse with either empty paginated response or actual data
 */
export async function withSafeModeCheckPaginated<T>(
  dataPromise: Promise<{ data: T; pagination?: any }>,
  fallbackData: T
): Promise<NextResponse> {
  const safeModeActive = await isSafeModeActive();

  if (safeModeActive) {
    return NextResponse.json({
      success: true,
      data: fallbackData,
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    });
  }

  const result = await dataPromise;
  return NextResponse.json({
    success: true,
    ...result,
  });
}

/**
 * Specialized wrapper for single object responses
 * Returns null when safe mode is active
 * @param dataPromise - Promise that resolves to single object or null
 * @returns NextResponse with either null or actual data
 */
export async function withSafeModeCheckSingle<T>(
  dataPromise: Promise<T | null>
): Promise<NextResponse> {
  return withSafeModeCheck(dataPromise, null);
}
