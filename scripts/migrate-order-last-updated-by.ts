/**
 * Migration Script: Populate last_updated_by field in existing orders
 *
 * This script will:
 * 1. Find all orders without last_updated_by
 * 2. Set last_updated_by to created_by or assigned_to (whichever is available)
 * 3. Set last_updated_at to updatedAt
 *
 * Run with: npx tsx scripts/migrate-order-last-updated-by.ts
 */

import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "MONGODB_URI is not defined in environment variables. Please set it in your .env.local file."
  );
}

async function migrateOrders() {
  try {
    console.log("🔌 Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI as string);
    console.log("✅ Connected to MongoDB");

    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection not established");
    }

    const ordersCollection = db.collection("orders");

    // Find orders without last_updated_by
    const ordersWithoutLastUpdatedBy = await ordersCollection
      .find({
        $or: [
          { last_updated_by: { $exists: false } },
          { last_updated_by: null },
        ],
      })
      .toArray();

    console.log(
      `📊 Found ${ordersWithoutLastUpdatedBy.length} orders without last_updated_by`
    );

    if (ordersWithoutLastUpdatedBy.length === 0) {
      console.log("✅ All orders already have last_updated_by field");
      return;
    }

    let updatedCount = 0;
    let skippedCount = 0;

    for (const order of ordersWithoutLastUpdatedBy) {
      // Try to use created_by first, then assigned_to, then skip
      const lastUpdatedBy = order.created_by || order.assigned_to;

      if (!lastUpdatedBy) {
        skippedCount++;
        continue;
      }

      await ordersCollection.updateOne(
        { _id: order._id },
        {
          $set: {
            last_updated_by: lastUpdatedBy,
            last_updated_at: order.updatedAt || order.createdAt || new Date(),
          },
        }
      );

      updatedCount++;

      if (updatedCount % 100 === 0) {
        console.log(`📝 Processed ${updatedCount} orders...`);
      }
    }

    console.log("\n✅ Migration completed!");
    console.log(`📊 Updated: ${updatedCount} orders`);
    console.log(
      `⚠️  Skipped: ${skippedCount} orders (no admin data available)`
    );

    // Create index for last_updated_by if it doesn't exist
    console.log("\n🔍 Creating index for last_updated_by...");
    await ordersCollection.createIndex({ last_updated_by: 1 });
    console.log("✅ Index created successfully");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
  }
}

// Run the migration
migrateOrders()
  .then(() => {
    console.log("✅ Migration script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Migration script failed:", error);
    process.exit(1);
  });
