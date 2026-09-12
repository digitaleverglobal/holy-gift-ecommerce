import { NextRequest } from "next/server";
import { authenticateApiSecret } from "@/features/admin/api-settings/server/authenticateApiSecret";
import { getAgentPerformance } from "@/features/external-api/v1/agents/getAgentPerformance";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

export async function GET(request: NextRequest) {
  try {
    await authenticateApiSecret(request.headers);
    const response = createSuccessResponse(
      await getAgentPerformance(request.nextUrl.searchParams),
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
