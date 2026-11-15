/**
 * Database Index Builder Script
 *
 * This script creates all necessary indexes for the Order Management system.
 * Run this after deploying to ensure optimal query performance.
 *
 * Usage (from project root):
 *   MONGODB_URI="your-connection-string" node scripts/build-indexes.js
 *
 * Or with .env file (if dotenv is installed):
 *   node scripts/build-indexes.js
 */

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

// Try to load dotenv if available
try {
  require("dotenv").config();
} catch (e) {
  // dotenv not available, try to read .env file manually
  try {
    const envPath = path.join(__dirname, "..", ".env.local");
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, "utf-8");
      envContent.split("\n").forEach((line) => {
        const [key, ...valueParts] = line.split("=");
        if (key && valueParts.length) {
          const value = valueParts
            .join("=")
            .trim()
            .replace(/^["']|["']$/g, "");
          process.env[key.trim()] = value;
        }
      });
    }
  } catch (err) {
    console.log("⚠️  Could not load .env file, using environment variables");
  }
}

async function buildIndexes() {
  try {
    console.log("🔗 Connecting to database...");

    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
    if (!mongoUri) {
      throw new Error(
        "MONGODB_URI or DATABASE_URL not found in environment variables"
      );
    }

    await mongoose.connect(mongoUri);
    console.log("✅ Connected to database");

    const db = mongoose.connection.db;
    const ordersCollection = db.collection("orders");

    console.log("📊 Building indexes for Order collection...");

    // Create all indexes
    const indexesToCreate = [
      { key: { createdAt: -1 }, name: "createdAt_-1" },
      { key: { customer: 1, createdAt: -1 }, name: "customer_1_createdAt_-1" },
      { key: { phone: 1, createdAt: -1 }, name: "phone_1_createdAt_-1" },
      {
        key: { order_status: 1, createdAt: -1 },
        name: "order_status_1_createdAt_-1",
      },
      {
        key: { assigned_to: 1, createdAt: -1 },
        name: "assigned_to_1_createdAt_-1",
      },
      {
        key: { assigned_to: 1, order_status: 1, createdAt: -1 },
        name: "assigned_to_1_order_status_1_createdAt_-1",
      },
      { key: { district: 1 }, name: "district_1" },
      { key: { thana: 1 }, name: "thana_1" },
      { key: { courier: 1 }, name: "courier_1" },
      { key: { courier_status: 1 }, name: "courier_status_1" },
      { key: { payment_status: 1 }, name: "payment_status_1" },
      { key: { is_printed: 1 }, name: "is_printed_1" },
      { key: { order_source: 1 }, name: "order_source_1" },
      { key: { order_tag: 1 }, name: "order_tag_1" },
      { key: { courier_submitted_at: -1 }, name: "courier_submitted_at_-1" },
      { key: { steadfast_sent_at: -1 }, name: "steadfast_sent_at_-1" },
      { key: { delivered_at: -1 }, name: "delivered_at_-1" },
      { key: { follow_up_date: 1 }, name: "follow_up_date_1" },
      // Steadfast webhook lookup; sparse to match the schema definition
      {
        key: { steadfast_consignment_id: 1 },
        name: "steadfast_consignment_id_1",
        sparse: true,
      },
    ];

    for (const indexSpec of indexesToCreate) {
      try {
        await ordersCollection.createIndex(indexSpec.key, {
          name: indexSpec.name,
          background: true,
          ...(indexSpec.sparse && { sparse: true }),
        });
        console.log(`  ✅ Created index: ${indexSpec.name}`);
      } catch (error) {
        if (error.code === 85 || error.codeName === "IndexOptionsConflict") {
          console.log(`  ⚠️  Index already exists: ${indexSpec.name}`);
        } else {
          console.error(
            `  ❌ Error creating index ${indexSpec.name}:`,
            error.message
          );
        }
      }
    }

    // Customer analytics joins and stable list pagination. createIndex is
    // additive and idempotent; existing indexes are never dropped.
    for (const [collection, keys] of [
      ["customers", [{ createdAt: -1, _id: 1 }, { name: 1, _id: 1 }]],
      ["orderitems", [{ order_id: 1 }]],
    ]) {
      for (const key of keys) {
        await db.collection(collection).createIndex(key);
        console.log(`  ✅ ${collection}: ${JSON.stringify(key)}`);
      }
    }

    console.log("\n✅ Index creation complete!");

    // List all indexes
    const indexes = await ordersCollection.indexes();
    console.log("\n📋 Current indexes:");
    indexes.forEach((index) => {
      console.log(`  - ${index.name}:`, JSON.stringify(index.key));
    });

    // Get collection statistics
    try {
      const stats = await db.command({ collStats: "orders" });
      console.log("\n📈 Collection Statistics:");
      console.log(`  - Total Documents: ${stats.count.toLocaleString()}`);
      console.log(
        `  - Total Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`
      );
      console.log(
        `  - Index Size: ${(stats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`
      );
      console.log(`  - Number of Indexes: ${stats.nindexes}`);
    } catch (error) {
      console.log("\n⚠️  Could not retrieve collection statistics");
    }
  } catch (error) {
    console.error("❌ Error building indexes:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("\n✅ Database connection closed");
    process.exit(0);
  }
}

buildIndexes();
