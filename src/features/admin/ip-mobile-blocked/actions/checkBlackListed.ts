"use server";

import { connectToDatabase } from "@/database/db";
import { BlockedEntryModel } from "@/features/admin/ip-mobile-blocked/schema/blockedEntryModel";

interface BlacklistCheckResult {
  success: boolean;
  isBlocked: boolean;
  blockedType?: "ip" | "mobile";
  blockedValue?: string;
  message?: string;
  error?: string;
}

/**
 * Server action to check if an IP address or mobile number is blacklisted
 * @param ip - IP address to check (optional)
 * @param mobile - Mobile number to check (optional)
 * @returns Promise<BlacklistCheckResult>
 */
export async function checkBlacklist(
  ip?: string | null,
  mobile?: string | null
): Promise<BlacklistCheckResult> {
  try {
    // Connect to database
    await connectToDatabase();

    const checks: Promise<any>[] = [];
    const checkTypes: ("ip" | "mobile")[] = [];

    // Prepare IP check if provided
    if (ip && ip.trim()) {
      checks.push(
        BlockedEntryModel.findOne({
          type: "ip",
          value: ip.trim(),
        }).lean()
      );
      checkTypes.push("ip");
    }

    // Prepare mobile check if provided
    if (mobile && mobile.trim()) {
      // Normalize mobile number to standard format (remove +88, 88, leading 0)
      let normalizedMobile = mobile.replace(/^\+88|^88|^0/, "");

      // Add leading 0 for Bangladesh format
      if (normalizedMobile.length === 10 && normalizedMobile.startsWith("1")) {
        normalizedMobile = "0" + normalizedMobile;
      }

      checks.push(
        BlockedEntryModel.findOne({
          type: "mobile",
          value: normalizedMobile,
        }).lean()
      );
      checkTypes.push("mobile");
    }

    // If no checks to perform
    if (checks.length === 0) {
      return {
        success: true,
        isBlocked: false,
        message: "No IP or mobile number provided for checking",
      };
    }

    // Execute all checks in parallel
    const results = await Promise.all(checks);

    // Check if any entry is blocked
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result) {
        return {
          success: true,
          isBlocked: true,
          blockedType: checkTypes[i],
          blockedValue: result.value,
          message: `Your ${
            checkTypes[i] === "ip" ? "IP address" : "mobile number"
          } has been blocked. Please contact customer support.`,
        };
      }
    }

    // No blocked entries found
    return {
      success: true,
      isBlocked: false,
      message: "Not blocked",
    };
  } catch (error) {
    console.error("Blacklist check error:", error);
    return {
      success: false,
      isBlocked: false,
      error: "Failed to check blacklist status",
    };
  }
}
