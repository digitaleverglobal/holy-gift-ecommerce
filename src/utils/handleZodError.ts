import { NextResponse } from "next/server";
import { ZodError, ZodIssue } from "zod";

const handleZodError = (error: ZodError) => {
  // Map Zod issues to meaningful messages
  const errorMessages = error.issues.map((issue: ZodIssue) => {
    const path = issue.path.join(".");
    return {
      field: path,
      message: issue.message,
    };
  });

  return NextResponse.json(
    {
      status: false,
      message: "Validation error",
      errorMessages,
    },
    { status: 400 }
  );
};

export default handleZodError;
