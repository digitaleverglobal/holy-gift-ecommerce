import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { IVRCallModel } from "@/features/admin/ivr/schema/ivrCall.schema";
import { fetchCallLogs } from "@/features/admin/ivr/lib/ivrService";
import { connectToDatabase } from "@/database/db";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/call-logs
 * Fetch and sync call logs from IVR provider
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: { total: 0, matched: 0, unmatched: 0, syncError: null, calls: [] },
      });
    }

    const { searchParams } = new URL(request.url);
    const from_date = searchParams.get("from_date");
    const to_date = searchParams.get("to_date");

    // Default to last 7 days if not provided
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);

    const fromDate = from_date || sevenDaysAgo.toISOString().split("T")[0];
    const toDate = to_date || today.toISOString().split("T")[0];

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(fromDate) || !dateRegex.test(toDate)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Invalid date format. Use YYYY-MM-DD",
          },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Get our local IVR call records first
    const localCalls = await IVRCallModel.find({
      created_at: {
        $gte: new Date(fromDate),
        $lte: new Date(toDate + "T23:59:59"),
      },
    }).lean();

    const localCallMap = new Map(
      localCalls.map((call: any) => [
        call.unique_id,
        { ...call, id: call._id.toString() },
      ])
    );

    // Try to fetch call logs from IVR provider
    let matched = 0;
    let unmatched = 0;
    let syncError: string | null = null;

    try {
      const ivrLogsResponse = await fetchCallLogs({
        fromDate: fromDate as string,
        toDate: toDate as string,
      });

      if (ivrLogsResponse.status === "success" && ivrLogsResponse.data) {
        // Update local records with data from IVR logs
        for (const logEntry of ivrLogsResponse.data) {
          const localRecord = localCallMap.get(logEntry.unique_id);

          if (localRecord) {
            // Update existing record with call details
            const updated = await IVRCallModel.findByIdAndUpdate(
              localRecord._id,
              {
                $set: {
                  call_status: mapCallStatus(logEntry.status),
                  digit_pressed: logEntry.digit_pressed || "",
                  call_time: logEntry.calltime
                    ? new Date(logEntry.calltime)
                    : undefined,
                },
              },
              { new: true }
            );

            // Update the map with synced data
            localCallMap.set(logEntry.unique_id, {
              ...localRecord,
              call_status: mapCallStatus(logEntry.status),
              digit_pressed: logEntry.digit_pressed || "",
              call_time: logEntry.calltime
                ? new Date(logEntry.calltime)
                : localRecord.call_time,
            });
            matched++;
          } else {
            // Call log from IVR that we don't have locally - add to results
            localCallMap.set(logEntry.unique_id, {
              unique_id: logEntry.unique_id,
              call_status: mapCallStatus(logEntry.status),
              digit_pressed: logEntry.digit_pressed || "",
              call_time: logEntry.calltime ? new Date(logEntry.calltime) : undefined,
              is_external: true, // Mark as not originated from our system
            });
            unmatched++;
          }
        }
      } else {
        syncError = "IVR provider returned unsuccessful response";
      }
    } catch (error: any) {
      console.error("Error fetching from IVR provider:", error);
      syncError = error.message || "Failed to fetch from IVR provider";
    }

    // Convert map to array for response
    const syncedCalls = Array.from(localCallMap.values());

    return NextResponse.json({
      success: true,
      data: {
        total: syncedCalls.length,
        matched,
        unmatched,
        syncError,
        calls: syncedCalls,
      },
    });
  } catch (error: any) {
    console.error("Error fetching call logs:", error);

    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to fetch call logs",
        },
      },
      { status: error instanceof AuthorizationError ? 403 : 500 }
    );
  }
}

/**
 * Map IVR provider status to our internal status
 */
function mapCallStatus(providerStatus: string): string {
  const statusMap: Record<string, string> = {
    ANSWERED: "answered",
    "NO ANSWER": "no_answer",
    FAILED: "failed",
    BUSY: "busy",
    COMPLETED: "completed",
  };

  return statusMap[providerStatus] || "initiated";
}
