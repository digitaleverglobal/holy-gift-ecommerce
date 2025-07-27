import { ZodError, ZodIssue } from "zod";

const handleZodError = (error: ZodError) => {
  // Map Zod issues to meaningful messages
  const errorMessages = error.issues.map((issue: ZodIssue) => {
    const path = issue.path.join(".");
    return `${path}: ${issue.message}`;
  });

  // Join messages with commas if multiple errors exist
  const combinedMessage = errorMessages.join(", ");

  return combinedMessage;
};

export default handleZodError;
