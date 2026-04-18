import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { NextResponse } from "next/server";

/**
 * Test SMS Sending API
 *
 * Usage:
 * GET /api/test-sms
 * GET /api/test-sms?phone=1701741656
 * GET /api/test-sms?phone=1701741656&message=Custom+test+message
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone");
    const customMessage = searchParams.get("message");

    console.log("=== SMS TEST API CALLED ===");
    console.log("Phone:", phone || "Using config.receive_sms_number");
    console.log("Message:", customMessage || "Using default test message");

    const result = await sendSMS({
      phoneNumber: phone || undefined,
      customMessage:
        customMessage ||
        "Test message from Holy Gift eCommerce - SMSQ Integration Test",
      templateKey: "",
    });

    console.log("=== SMS TEST RESULT ===");
    console.log(JSON.stringify(result, null, 2));

    return NextResponse.json({
      success: result.success,
      message: result.message,
      data: result.data,
      error: result.error,
      timestamp: new Date().toISOString(),
      testParams: {
        phoneNumber: phone || "config.receive_sms_number",
        messageType: customMessage ? "custom" : "default",
      },
    });
  } catch (error) {
    console.error("=== SMS TEST ERROR ===");
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
