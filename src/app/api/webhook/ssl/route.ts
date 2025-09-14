import { createSuccessResponse } from "@/lib/errors/error-handler";

export async function POST(request: Request) {
  console.log("Body Here:", request.body);
  return createSuccessResponse({ message: "Webhook received" });
}
