/**
 * Migration Script: SMS Config - Move to Provider-Specific Fields
 *
 * This script migrates existing SMS configurations from the old flat structure
 * to the new provider-specific nested structure.
 *
 * Old Structure:
 * {
 *   provider: "SMSQ",
 *   apiKey: "...",
 *   clientId: "...",
 *   senderId: "..."
 * }
 *
 * New Structure:
 * {
 *   provider: "SMSQ",
 *   smsqConfig: {
 *     apiKey: "...",
 *     clientId: "...",
 *     senderId: "..."
 *   }
 * }
 *
 * Usage:
 * npm run ts-node scripts/migrate-sms-config.ts
 * Or:
 * node scripts/migrate-sms-config.js (if compiled)
 */

import mongoose from "mongoose";
import SMSConfigModel from "../src/features/admin/sms/schema/smsConfigSchema";
import { SMSProvider } from "../src/features/admin/sms/types/smsConfig.types";

const MONGODB_URI = process.env.MONGODB_URI || process.env.DATABASE_URL || "";

async function migrateSMSConfig() {
  try {
    console.log("🚀 Starting SMS Config Migration...\n");

    // Connect to MongoDB
    if (!MONGODB_URI) {
      throw new Error(
        "MONGODB_URI or DATABASE_URL environment variable is not set"
      );
    }

    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB\n");

    // Find all SMS configs
    const configs = await SMSConfigModel.find({});
    console.log(`📊 Found ${configs.length} SMS configuration(s) to migrate\n`);

    if (configs.length === 0) {
      console.log("ℹ️  No SMS configurations found. Nothing to migrate.");
      return;
    }

    let migratedCount = 0;
    let skippedCount = 0;

    for (const config of configs) {
      console.log(`\n📝 Processing config ID: ${config._id}`);
      console.log(`   Provider: ${config.provider}`);

      // Check if already migrated (has provider-specific config)
      const isAlreadyMigrated =
        config.bulkSmsDhakaConfig ||
        config.bulkSmsBdConfig ||
        config.smsInBdConfig ||
        config.reveSmsConfig ||
        config.smsqConfig ||
        config.customConfig;

      if (isAlreadyMigrated) {
        console.log("   ⏭️  Already migrated, skipping...");
        skippedCount++;
        continue;
      }

      // Migrate based on provider
      const configDoc = config as any; // Type assertion for old fields
      let updated = false;

      switch (config.provider) {
        case SMSProvider.BULK_SMS_DHAKA:
          if (configDoc.apiKey !== undefined) {
            config.bulkSmsDhakaConfig = {
              apiKey: configDoc.apiKey || "",
            };
            updated = true;
            console.log("   ✅ Migrated Bulk SMS Dhaka config");
          }
          break;

        case SMSProvider.BULK_SMS_BD:
          if (
            configDoc.apiKey !== undefined ||
            configDoc.senderId !== undefined
          ) {
            config.bulkSmsBdConfig = {
              apiKey: configDoc.apiKey || "",
              senderId: configDoc.senderId || "",
            };
            updated = true;
            console.log("   ✅ Migrated Bulk SMS BD config");
          }
          break;

        case SMSProvider.SMS_IN_BD:
          if (
            configDoc.apiKey !== undefined ||
            configDoc.senderId !== undefined
          ) {
            config.smsInBdConfig = {
              apiKey: configDoc.apiKey || "",
              senderId: configDoc.senderId || "8809617614969",
            };
            updated = true;
            console.log("   ✅ Migrated SMS in BD config");
          }
          break;

        case SMSProvider.REVE_SMS:
          if (
            configDoc.apiKey !== undefined ||
            configDoc.secretKey !== undefined ||
            configDoc.clientId !== undefined ||
            configDoc.senderId !== undefined
          ) {
            config.reveSmsConfig = {
              apiKey: configDoc.apiKey || "",
              secretKey: configDoc.secretKey || "",
              clientId: configDoc.clientId || "",
              senderId: configDoc.senderId || "",
            };
            updated = true;
            console.log("   ✅ Migrated REVE SMS config");
          }
          break;

        case SMSProvider.SMSQ:
          if (
            configDoc.apiKey !== undefined ||
            configDoc.clientId !== undefined ||
            configDoc.senderId !== undefined
          ) {
            config.smsqConfig = {
              apiKey: configDoc.apiKey || "",
              clientId: configDoc.clientId || "",
              senderId: configDoc.senderId || "",
            };
            updated = true;
            console.log("   ✅ Migrated SMSQ config");
          }
          break;

        case SMSProvider.CUSTOM:
          if (
            configDoc.apiUrl !== undefined ||
            configDoc.httpMethod !== undefined ||
            configDoc.parameters !== undefined
          ) {
            config.customConfig = {
              apiUrl: configDoc.apiUrl || "",
              httpMethod: configDoc.httpMethod || "GET",
              parameters: configDoc.parameters || "",
              headers: configDoc.headers || "",
            };
            updated = true;
            console.log("   ✅ Migrated Custom config");
          }
          break;

        default:
          console.log(`   ⚠️  Unknown provider: ${config.provider}`);
      }

      // Initialize all other provider configs with defaults if not present
      if (!config.bulkSmsDhakaConfig) {
        config.bulkSmsDhakaConfig = { apiKey: "" };
      }
      if (!config.bulkSmsBdConfig) {
        config.bulkSmsBdConfig = { apiKey: "", senderId: "" };
      }
      if (!config.smsInBdConfig) {
        config.smsInBdConfig = { apiKey: "", senderId: "8809617614969" };
      }
      if (!config.reveSmsConfig) {
        config.reveSmsConfig = {
          apiKey: "",
          secretKey: "",
          clientId: "",
          senderId: "",
        };
      }
      if (!config.smsqConfig) {
        config.smsqConfig = { apiKey: "", clientId: "", senderId: "" };
      }
      if (!config.customConfig) {
        config.customConfig = {
          apiUrl: "",
          httpMethod: "GET",
          parameters: "",
          headers: "",
        };
      }

      if (updated) {
        // Save the migrated config
        await config.save();
        migratedCount++;
        console.log("   💾 Saved migrated config");
      }
    }

    console.log("\n" + "=".repeat(50));
    console.log("📊 Migration Summary:");
    console.log(`   ✅ Migrated: ${migratedCount}`);
    console.log(`   ⏭️  Skipped (already migrated): ${skippedCount}`);
    console.log(`   📝 Total: ${configs.length}`);
    console.log("=".repeat(50));

    console.log("\n✨ Migration completed successfully!\n");
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    throw error;
  } finally {
    // Close MongoDB connection
    await mongoose.disconnect();
    console.log("👋 Disconnected from MongoDB\n");
  }
}

// Run the migration
if (require.main === module) {
  migrateSMSConfig()
    .then(() => {
      console.log("🎉 All done!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Fatal error:", error);
      process.exit(1);
    });
}

export default migrateSMSConfig;
