import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  getPathaoAreas,
  getPathaoCities,
  getPathaoZones,
  searchPathaoLocations,
} from "@/lib/delivery/pathaoLocations";
import { sendResponse } from "@/utils/sendResponse";

/**
 * GET /api/admin/pathao/locations
 *   ?type=cities
 *   ?type=zones&city_id=1
 *   ?type=areas&zone_id=298
 *   ?type=search&q=uttara
 * Pathao's own location lists (cached for a week) for the location picker.
 */
export async function GET(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const type = params.get("type");
  const positiveId = (name: string) => {
    const value = Number(params.get(name));
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  };

  try {
    switch (type) {
      case "cities":
        return NextResponse.json(sendResponse(true, "Cities", await getPathaoCities()));
      case "zones": {
        const cityId = positiveId("city_id");
        if (!cityId) break;
        return NextResponse.json(sendResponse(true, "Zones", await getPathaoZones(cityId)));
      }
      case "areas": {
        const zoneId = positiveId("zone_id");
        if (!zoneId) break;
        return NextResponse.json(sendResponse(true, "Areas", await getPathaoAreas(zoneId)));
      }
      case "search":
        return NextResponse.json(
          sendResponse(true, "Locations", await searchPathaoLocations(params.get("q") || "")),
        );
      default:
        break;
    }
    return NextResponse.json(sendResponse(false, "Invalid location request"), { status: 400 });
  } catch (error) {
    // Pathao's own errors must not reach the browser as 401s.
    return NextResponse.json(
      sendResponse(false, error instanceof Error ? error.message : "Could not load Pathao locations"),
      { status: 502 },
    );
  }
}
