/**
 * Complaint System Migration Script
 *
 * This script migrates the existing support system to the new complaint management system.
 *
 * Migrations performed:
 * 1. Add ticket_type field to existing support tickets (default: "fcr")
 * 2. Initialize customer complaint statistics
 * 3. Build complaint history from past tickets
 *
 * Usage:
 *   ts-node scripts/migrate-complaint-system.ts
 */

import mongoose from "mongoose";
import { SupportModel } from "../features/admin/support/support/schema/support.schema";
import { CustomerModel } from "../features/admin/customer/schema/customerSchema";
import { ICustomerComplaintStats } from "../features/admin/customer/types/customerType";
import { connectToDatabase } from "../database/db";

interface MigrationResult {
  success: boolean;
  message: string;
  details: {
    tickets_migrated: number;
    customers_updated: number;
    errors: string[];
  };
}

export async function migrateComplaintSystem(): Promise<MigrationResult> {
  const errors: string[] = [];
  let ticketsMigrated = 0;
  let customersUpdated = 0;

  try {
    console.log("🚀 Starting Complaint System Migration...");
    console.log("─────────────────────────────────────────────────────────────");

    // Connect to database
    await connectToDatabase();
    console.log("✅ Connected to database");

    // ═══════════════════════════════════════════════════════════════
    // STEP 1: Migrate existing support tickets
    // ═══════════════════════════════════════════════════════════════
    console.log("\n📋 Step 1: Migrating support tickets...");

    const supportResult = await SupportModel.updateMany(
      { ticket_type: { $exists: false } },
      {
        $set: {
          ticket_type: "fcr", // Default existing tickets to FCR
          escalation_level: 0,
          sla_warning_sent: false,
          sla_warning_level: 0,
        },
      }
    );

    ticketsMigrated = supportResult.modifiedCount || 0;
    console.log(`   ✅ Migrated ${ticketsMigrated} support tickets to FCR type`);

    // ═══════════════════════════════════════════════════════════════
    // STEP 2: Fetch all customers with their support tickets
    // ═══════════════════════════════════════════════════════════════
    console.log("\n👥 Step 2: Building customer complaint statistics...");

    // Get all customers
    const customers = await CustomerModel.find({}).lean();

    console.log(`   📊 Found ${customers.length} customers to process`);

    // ═══════════════════════════════════════════════════════════════
    // STEP 3: Update each customer with complaint statistics
    // ═══════════════════════════════════════════════════════════════
    for (const customer of customers) {
      try {
        // Get all support tickets for this customer
        const tickets = await SupportModel.find({
          customer_number: customer.phone,
        }).sort({ created_at: -1 });

        if (tickets.length === 0) {
          continue; // Skip customers with no tickets
        }

        // Calculate complaint statistics
        const stats: ICustomerComplaintStats = {
          total_complaints: tickets.length,
          open_complaints: tickets.filter((t) =>
            ["pending", "inprogress"].includes(t.status)
          ).length,
          resolved_complaints: tickets.filter((t) =>
            ["resolved", "closed"].includes(t.status)
          ).length,
          escalated_complaints: tickets.filter((t) =>
            t.escalation_level && t.escalation_level > 0
          ).length,
          fcr_count: tickets.filter((t) => t.ticket_type === "fcr").length,
          last_complaint_date:
            tickets.length > 0 ? tickets[0].created_at : undefined,
          avg_resolution_time_hours: 0,
          sla_breach_count: tickets.filter((t) => t.sla_breach_at).length,
        };

        // Calculate average resolution time (for resolved tickets)
        const resolvedTickets = tickets.filter(
          (t) =>
            ["resolved", "closed"].includes(t.status) &&
            t.created_at &&
            (t.fcr_resolved_at || t.updated_at)
        );

        if (resolvedTickets.length > 0) {
          const totalTime = resolvedTickets.reduce((sum, ticket) => {
            const resolvedAt = ticket.fcr_resolved_at || ticket.updated_at;
            const diffMs = resolvedAt.getTime() - ticket.created_at.getTime();
            return sum + diffMs;
          }, 0);
          stats.avg_resolution_time_hours = totalTime / resolvedTickets.length / (1000 * 60 * 60);
        }

        // Build complaint history
        const history = tickets.map((ticket) => ({
          ticket_number: ticket.ticket_number,
          ticket_type: ticket.ticket_type,
          complaint_type: undefined, // Will be populated if category is available
          status: ticket.status,
          created_at: ticket.created_at,
          resolved_at: ticket.fcr_resolved_at || ticket.updated_at,
          sla_met: ticket.sla_deadline
            ? ticket.sla_deadline >= (ticket.updated_at || ticket.created_at)
            : undefined,
          escalation_level: ticket.escalation_level,
          customer_satisfied: ticket.customer_satisfied,
        }));

        // Calculate risk score (0-100)
        // Factors: escalation rate, SLA breach rate, repeat complaints
        const escalationRate = stats.total_complaints > 0
          ? (stats.escalated_complaints / stats.total_complaints) * 100
          : 0;
        const breachRate = stats.total_complaints > 0
          ? (stats.sla_breach_count / stats.total_complaints) * 100
          : 0;
        const repeatFactor = Math.min(stats.total_complaints * 5, 50); // Max 50 points

        const riskScore = Math.min(
          Math.round((escalationRate * 0.4 + breachRate * 0.3 + repeatFactor) / 0.8),
          100
        );

        // Update customer document
        await CustomerModel.updateOne(
          { _id: customer._id },
          {
            $set: {
              complaint_stats: stats,
              complaint_history: history,
              risk_score: riskScore,
              vip_customer: customer.vip_customer || false, // Preserve existing VIP status
            },
          }
        );

        customersUpdated++;

        if (customersUpdated % 100 === 0) {
          console.log(`   📊 Processed ${customersUpdated}/${customers.length} customers...`);
        }
      } catch (error) {
        const errorMsg = `Failed to update customer ${customer.phone}: ${error}`;
        errors.push(errorMsg);
        console.error(`   ❌ ${errorMsg}`);
      }
    }

    console.log(`   ✅ Updated ${customersUpdated} customers with complaint statistics`);

    // ═══════════════════════════════════════════════════════════════
    // MIGRATION COMPLETE
    // ═══════════════════════════════════════════════════════════════
    console.log("\n─────────────────────────────────────────────────────────────");
    console.log("✅ Migration completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`   • Tickets migrated: ${ticketsMigrated}`);
    console.log(`   • Customers updated: ${customersUpdated}`);
    console.log(`   • Errors: ${errors.length}`);

    if (errors.length > 0) {
      console.log("\n⚠️  Errors encountered:");
      errors.forEach((err, i) => console.log(`   ${i + 1}. ${err}`));
    }

    return {
      success: true,
      message: "Migration completed successfully",
      details: {
        tickets_migrated: ticketsMigrated,
        customers_updated: customersUpdated,
        errors,
      },
    };
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    return {
      success: false,
      message: `Migration failed: ${error}`,
      details: {
        tickets_migrated: ticketsMigrated,
        customers_updated: customersUpdated,
        errors: [...errors, String(error)],
      },
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// ROLLBACK FUNCTION (in case migration needs to be reverted)
// ═══════════════════════════════════════════════════════════════

export async function rollbackComplaintSystemMigration(): Promise<void> {
  try {
    console.log("🔄 Rolling back Complaint System Migration...");

    await connectToDatabase();

    // Remove ticket_type from all tickets
    await SupportModel.updateMany(
      {},
      {
        $unset: {
          ticket_type: "",
          fcr_resolved_at: "",
          fcr_resolved_by: "",
          fcr_resolution_notes: "",
          complaint_team: "",
          sla_deadline: "",
          sla_priority: "",
          escalation_level: "",
          reassignment_history: "",
          sla_breach_at: "",
          sla_warning_sent: "",
          sla_warning_level: "",
          first_response_at: "",
          resolution_started_at: "",
          customer_satisfied: "",
          customer_feedback: "",
          communications: "",
        },
      }
    );

    // Remove complaint fields from customers
    await CustomerModel.updateMany(
      {},
      {
        $unset: {
          complaint_stats: "",
          complaint_history: "",
          risk_score: "",
          vip_customer: "",
        },
      }
    );

    console.log("✅ Rollback completed successfully");
  } catch (error) {
    console.error("❌ Rollback failed:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// CLI EXECUTION
// ═══════════════════════════════════════════════════════════════

if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === "rollback") {
    rollbackComplaintSystemMigration()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  } else {
    migrateComplaintSystem()
      .then((result) => {
        process.exit(result.success ? 0 : 1);
      })
      .catch(() => process.exit(1));
  }
}
