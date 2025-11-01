import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";

export async function checkOfficeIpServerSide(): Promise<void> {
  // Skip IP checking in development or if disabled via env var
  if (
    process.env.NODE_ENV === "development" ||
    process.env.DISABLE_IP_CHECK === "true"
  ) {
    return;
  }

  try {
    const headersList = await headers();

    // Get client IP from headers
    const forwardedFor = headersList.get("x-forwarded-for");
    const realIp = headersList.get("x-real-ip");
    const cfConnectingIp = headersList.get("cf-connecting-ip");

    let clientIp = "127.0.0.1";

    if (forwardedFor) {
      clientIp = forwardedFor.split(",")[0].trim();
    } else if (realIp) {
      clientIp = realIp.trim();
    } else if (cfConnectingIp) {
      clientIp = cfConnectingIp.trim();
    }

    await connectToDatabase();

    // Get all active office IPs
    const activeOfficeIps = await OfficeIpModel.find({
      is_active: true,
    }).lean();

    // If no office IPs are configured, allow access from anywhere
    if (activeOfficeIps.length === 0) {
      return; // Allow access
    }

    // Check if current IP is in the whitelist
    const isIpWhitelisted = activeOfficeIps.some(
      (entry) => entry.ip_address === clientIp
    );

    if (!isIpWhitelisted) {
      // Redirect to access denied page
      redirect(
        `/admin/access-denied?reason=ip-restricted&ip=${encodeURIComponent(
          clientIp
        )}`
      );
    }
  } catch (error) {
    console.error("Error checking office IP access:", error);
    // On error, allow access to prevent admin lockout
  }
}
