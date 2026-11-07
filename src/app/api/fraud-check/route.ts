import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  findSharedCourierCredential,
  listConfiguredCouriers,
} from "@/lib/couriers/credentialStore";
import { PathaoService } from "@/lib/couriers/pathao";
import { SteadfastService } from "@/lib/couriers/steadfast";
import { RedxService } from "@/lib/couriers/redx";
import { PaperflyService } from "@/lib/couriers/paperfly";
import { CourierCredentialValidation } from "@/features/admin/courier-credentials/validation/courier-credential.validation";
import { FraudCheckResult } from "@/features/admin/courier-credentials/types/courier-credential.types";

const VALID_COURIERS = ["pathao", "steadfast", "redx", "paperfly"] as const;

async function checkCourier(
  courier: typeof VALID_COURIERS[number],
  phone: string
): Promise<FraudCheckResult> {
  const record = await findSharedCourierCredential(courier);

  if (!record) {
    return {
      source: courier,
      total: null,
      success: null,
      failed: null,
      risk: null,
      error: "Credentials not configured",
    };
  }

  try {
    switch (courier) {
      case "pathao": {
        const service = new PathaoService();
        return await service.check(phone);
      }
      case "steadfast": {
        const service = new SteadfastService();
        return await service.check(phone);
      }
      case "redx": {
        const service = new RedxService();
        return await service.check(phone);
      }
      case "paperfly": {
        const service = new PaperflyService();
        return await service.check(phone);
      }
      default:
        return {
          source: courier,
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: "Unknown courier",
        };
    }
  } catch (error: any) {
    return {
      source: courier,
      total: null,
      success: null,
      failed: null,
      risk: null,
      error: error?.message || "Unknown error",
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    // Staff only: checks run on the company courier accounts, so a logged-in
    // shop customer must not be able to look up any phone number
    if (!session?.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }

    const body = await request.json();

    const { phone } = CourierCredentialValidation.fraudCheckSchema.parse(body);

    await connectToDatabase();
    const enabledCouriers = await listConfiguredCouriers();
    const couriersToCheck = enabledCouriers.length > 0 ? enabledCouriers : VALID_COURIERS;

    const results = await Promise.all(
      couriersToCheck.map((courier) =>
        checkCourier(courier as typeof VALID_COURIERS[number], phone)
      )
    );

    const summary = {
      totalChecks: results.length,
      successful: results.filter((r) => !r.error).length,
      failed: results.filter((r) => !!r.error).length,
    };

    const riskScores = results
      .filter((r) => r.risk)
      .map((r) => r.risk);

    const overallRisk: "low" | "high" | "unknown" =
      riskScores.length === 0
        ? "unknown"
        : riskScores.some((r) => r === "high")
        ? "high"
        : "low";

    return createSuccessResponse({
      phone,
      results,
      summary,
      overallRisk,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    // Staff only: checks run on the company courier accounts, so a logged-in
    // shop customer must not be able to look up any phone number
    if (!session?.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }

    const searchParams = request.nextUrl.searchParams;
    const phone = searchParams.get("phone");

    if (!phone) {
      return createSuccessResponse({
        message: "Provide 'phone' query parameter to run fraud check",
      });
    }

    await connectToDatabase();
    const enabledCouriers = await listConfiguredCouriers();
    const couriersToCheck = enabledCouriers.length > 0 ? enabledCouriers : VALID_COURIERS;

    const results = await Promise.all(
      couriersToCheck.map((courier) =>
        checkCourier(courier as typeof VALID_COURIERS[number], phone)
      )
    );

    const summary = {
      totalChecks: results.length,
      successful: results.filter((r) => !r.error).length,
      failed: results.filter((r) => !!r.error).length,
    };

    const riskScores = results
      .filter((r) => r.risk)
      .map((r) => r.risk);

    const overallRisk: "low" | "high" | "unknown" =
      riskScores.length === 0
        ? "unknown"
        : riskScores.some((r) => r === "high")
        ? "high"
        : "low";

    return createSuccessResponse({
      phone,
      results,
      summary,
      overallRisk,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
