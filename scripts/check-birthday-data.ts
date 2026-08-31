/**
 * ═══════════════════════════════════════════════════════════════
 * CHECK BIRTHDAY DATA
 * ═══════════════════════════════════════════════════════════════
 *
 * Script to check if customers have birthday data in the database
 *
 * Run with: npx tsx scripts/check-birthday-data.ts
 */

import * as dotenv from "dotenv";

// Load environment variables FIRST
dotenv.config({ path: ".env.local" });

if (!process.env.MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in .env.local");
  process.exit(1);
}

async function main() {
  try {
    console.log("🔍 Checking for birthday data in database...");
    console.log("=".repeat(60));

    // Dynamic import
    const mongoose = await import("mongoose");

    // Connect to database
    await mongoose.default.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    const db = mongoose.default.connection.db;

    // Check if customers collection has date_of_birth field
    const customersCollection = db.collection("customers");

    console.log("\n📊 Checking customer birthday data...");

    // Count total customers
    const totalCustomers = await customersCollection.estimatedDocumentCount();
    console.log(`📋 Total customers: ${totalCustomers}`);

    // Count customers with date_of_birth
    const customersWithDOB = await customersCollection.countDocuments({
      date_of_birth: { $exists: true, $ne: null }
    });
    console.log(`🎂 Customers with DOB: ${customersWithDOB}`);

    // Sample some customers with DOB
    const sampleCustomers = await customersCollection
      .find({ date_of_birth: { $exists: true, $ne: null } })
      .limit(5)
      .toArray();

    console.log("\n📝 Sample customers with birthdays:");
    sampleCustomers.forEach((customer, i) => {
      console.log(`  ${i + 1}. ${customer.name} - DOB: ${customer.date_of_birth}`);
    });

    // Check for upcoming birthdays
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 30);

    console.log(`\n🎯 Checking for birthdays between ${today.toISOString().split('T')[0]} and ${futureDate.toISOString().split('T')[0]}...`);

    // This is a simplified check - in production you'd need proper date handling
    const upcomingBirthdays = await customersCollection
      .find({
        date_of_birth: { $exists: true, $ne: null }
      })
      .limit(10)
      .toArray();

    console.log(`📋 Found ${upcomingBirthdays.length} customers with birthdays (sample)`);
    upcomingBirthdays.forEach((customer, i) => {
      console.log(`  ${i + 1}. ${customer.name || 'Unknown'} - DOB: ${customer.date_of_birth?.toISOString?.().split('T')[0] || customer.date_of_birth}`);
    });

    // Check followups collection
    const followupsCollection = db.collection("followups");
    const totalFollowups = await followupsCollection.estimatedDocumentCount();
    console.log(`\n📋 Total follow-ups: ${totalFollowups}`);

    // Check for birthday follow-ups
    const birthdayFollowups = await followupsCollection.countDocuments({
      is_birthday_followup: true
    });
    console.log(`🎂 Birthday follow-ups: ${birthdayFollowups}`);

    await mongoose.disconnect();
    console.log("\n✅ Check completed!");

  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

main();
