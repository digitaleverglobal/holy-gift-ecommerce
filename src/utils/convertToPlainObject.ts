import { Types } from "mongoose";

/**
 * Converts MongoDB documents to plain objects by handling ObjectIds and other MongoDB-specific types
 * This is necessary for serialization when passing data from Server Components to Client Components
 */
export function convertToPlainObject<T>(obj: any): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle ObjectId
  if (obj instanceof Types.ObjectId) {
    return obj.toString() as T;
  }

  // Handle Date objects
  if (obj instanceof Date) {
    return obj.toISOString() as T;
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map((item) => convertToPlainObject(item)) as T;
  }

  // Handle plain objects
  if (typeof obj === "object" && obj.constructor === Object) {
    const result: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        result[key] = convertToPlainObject(obj[key]);
      }
    }
    return result as T;
  }

  // Handle MongoDB document objects (with _id, __v, etc.)
  if (typeof obj === "object" && obj._id) {
    const result: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key) && key !== "__v") {
        result[key] = convertToPlainObject(obj[key]);
      }
    }
    return result as T;
  }

  // Return primitive values as-is
  return obj as T;
}
