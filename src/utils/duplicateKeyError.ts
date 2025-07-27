import { MongoServerError } from "mongodb";

export const handleDuplicateKeyError = (error: MongoServerError): string => {
  if (error?.code === 11000) {
    const key = Object.keys(error.keyValue)[0]; // Get the duplicate key field
    const value = error.keyValue[key]; // Get the duplicate value
    return `The ${key} '${value}' already exists. Please use a different value.`;
  }

  return error instanceof Error ? error.message : "An unknown error occurred.";
};
