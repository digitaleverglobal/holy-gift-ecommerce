import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phoneNumbers, message } = body;

    // Validate input
    if (!message || !message.trim()) {
      return NextResponse.json(
        { success: false, message: "Message is required" },
        { status: 400 }
      );
    }

    if (
      !phoneNumbers ||
      !Array.isArray(phoneNumbers) ||
      phoneNumbers.length === 0
    ) {
      return NextResponse.json(
        { success: false, message: "At least one phone number is required" },
        { status: 400 }
      );
    }

    // Send SMS to all phone numbers
    const results = await Promise.allSettled(
      phoneNumbers.map((phoneNumber: string) =>
        sendSMS({
          phoneNumber,
          customMessage: message.trim(),
        })
      )
    );

    // Count successful and failed sends
    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled" && result.value.success) {
        successCount++;
      } else {
        failCount++;
        const errorMessage =
          result.status === "fulfilled"
            ? result.value.message
            : result.reason?.message || "Unknown error";
        errors.push(`${phoneNumbers[index]}: ${errorMessage}`);
      }
    });

    // Return results
    return NextResponse.json({
      success: successCount > 0,
      message:
        successCount > 0 && failCount === 0
          ? `SMS sent successfully to ${successCount} customer${
              successCount > 1 ? "s" : ""
            }`
          : successCount > 0 && failCount > 0
          ? `SMS sent to ${successCount} customer${
              successCount > 1 ? "s" : ""
            }, failed for ${failCount}`
          : "Failed to send SMS to all customers",
      data: {
        successCount,
        failCount,
        errors: failCount > 0 ? errors : undefined,
      },
    });
  } catch (error) {
    console.error("SMS API Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
