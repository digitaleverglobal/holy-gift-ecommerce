/**
 * ═══════════════════════════════════════════════════════════════
 * RUN BIRTHDAY CRON JOB
 * ═══════════════════════════════════════════════════════════════
 *
 * Test script to run the birthday cron job with environment variables
 *
 * Run with: npx tsx scripts/run-birthday-cron.ts
 */

import * as dotenv from "dotenv";

// Load environment variables from .env.local FIRST, before any other imports
dotenv.config({ path: ".env.local" });

// Verify MONGODB_URI is set
if (!process.env.MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in .env.local");
  console.error("Please add MONGODB_URI to your .env.local file");
  process.exit(1);
}

async function main() {
  try {
    console.log("🎂 Running Birthday Cron Job...");
    console.log("=".repeat(60));
    console.log("📌 MONGODB_URI:", process.env.MONGODB_URI?.substring(0, 20) + "...");

    // Dynamic import to ensure dotenv loads first
    const { runBirthdayCronJob } = await import("../src/features/admin/followups/server/birthdayCronJobService");

    const result = await runBirthdayCronJob({
      dryRun: true, // Use dry run to test first
      daysAhead: 30, // Check 30 days ahead to find more birthdays
      sendNotifications: false,
      sendAdminAlert: false,
    });

    console.log("\n✅ Birthday Cron Job Completed!");
    console.log("📊 Results:", result);
  } catch (error) {
    console.error("❌ Error running birthday cron job:", error);
    process.exit(1);
  }
}

main();
