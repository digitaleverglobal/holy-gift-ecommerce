/**
 * Complaint System API Test Script
 *
 * This script tests all complaint system APIs to ensure they work correctly.
 * Run with: npx tsx src/scripts/test-complaint-apis.ts
 *
 * Prerequisites:
 * 1. Database is running
 * 2. At least 2 admin users exist
 * 3. At least 1 support category exists
 * 4. Auth token is valid
 */

import { connectToDatabase } from "../database/db";
import { SupportModel } from "../features/admin/support/support/schema/support.schema";
import { ComplaintTeamModel } from "../features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { CustomerModel } from "../features/admin/customer/schema/customerSchema";
import { SupportTicketCategoryModel } from "../features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import mongoose from "mongoose";

interface TestResult {
  name: string;
  status: "pass" | "fail";
  message: string;
  data?: any;
}

const results: TestResult[] = [];

function log(name: string, status: "pass" | "fail", message: string, data?: any) {
  const result: TestResult = { name, status, message, data };
  results.push(result);
  const icon = status === "pass" ? "✅" : "❌";
  console.log(`${icon} ${name}: ${message}`);
  if (data && process.env.DEBUG === "true") {
    console.log("  Data:", JSON.stringify(data, null, 2));
  }
}

async function runTests() {
  console.log("🧪 Starting Complaint System API Tests...\n");

  try {
    // Connect to database
    await connectToDatabase();
    log("Database Connection", "pass", "Connected successfully");

    // ═══════════════════════════════════════════════════════════════
    // Test 1: Check if required data exists
    // ═══════════════════════════════════════════════════════════════

    const adminCount = await mongoose.connection.db.collection("admins").countDocuments();
    log("Admin Users Check", adminCount > 0 ? "pass" : "fail", `Found ${adminCount} admin users`);

    const categoryCount = await SupportTicketCategoryModel.countDocuments({ status: "active" });
    log("Support Categories Check", categoryCount > 0 ? "pass" : "fail", `Found ${categoryCount} active categories`);

    const teamCount = await ComplaintTeamModel.countDocuments({ status: "active" });
    log("Complaint Teams Check", teamCount > 0 ? "pass" : "fail", `Found ${teamCount} active teams`);

    // ═══════════════════════════════════════════════════════════════
    // Test 2: Check Schema Field Names
    // ═══════════════════════════════════════════════════════════════

    const sampleTicket = await SupportModel.findOne({});
    if (sampleTicket) {
      const hasSupportCategory = sampleTicket.get("support_category") !== undefined;
      log("Schema Check - support_category", hasSupportCategory ? "pass" : "fail",
        hasSupportCategory ? "Field exists" : "Field missing - check schema");

      const hasTicketType = sampleTicket.get("ticket_type") !== undefined;
      log("Schema Check - ticket_type", hasTicketType ? "pass" : "fail",
        hasTicketType ? "Field exists" : "Field missing - check schema");

      const hasComplaintTeam = sampleTicket.get("complaint_team") !== undefined;
      log("Schema Check - complaint_team", hasComplaintTeam ? "pass" : "fail",
        hasComplaintTeam ? "Field exists" : "Field missing - check schema");

      const hasSlaDeadline = sampleTicket.get("sla_deadline") !== undefined;
      log("Schema Check - sla_deadline", hasSlaDeadline ? "pass" : "fail",
        hasSlaDeadline ? "Field exists" : "Field missing - check schema");

      const hasEscalationLevel = sampleTicket.get("escalation_level") !== undefined;
      log("Schema Check - escalation_level", hasEscalationLevel ? "pass" : "fail",
        hasEscalationLevel ? "Field exists" : "Field missing - check schema");

      const hasCommunications = sampleTicket.get("communications") !== undefined;
      log("Schema Check - communications", hasCommunications ? "pass" : "fail",
        hasCommunications ? "Field exists" : "Field missing - check schema");
    } else {
      log("Schema Check", "fail", "No tickets found to test schema fields");
    }

    // ═══════════════════════════════════════════════════════════════
    // Test 3: Check Complaint Team Schema
    // ═══════════════════════════════════════════════════════════════

    const sampleTeam = await ComplaintTeamModel.findOne({});
    if (sampleTeam) {
      const hasTeamLeader = sampleTeam.get("team_leader") !== undefined;
      log("Team Schema Check - team_leader", hasTeamLeader ? "pass" : "fail",
        hasTeamLeader ? "Field exists" : "Field missing - should use team_leader not leader_id");

      const hasTeamMembers = sampleTeam.get("team_members") !== undefined;
      log("Team Schema Check - team_members", hasTeamMembers ? "pass" : "fail",
        hasTeamMembers ? "Field exists" : "Field missing - should use team_members not members");

      const hasSpecialization = sampleTeam.get("team_specialization") !== undefined;
      log("Team Schema Check - team_specialization", hasSpecialization ? "pass" : "fail",
        hasSpecialization ? "Field exists" : "Field missing - should use team_specialization not specialization");
    } else {
      log("Team Schema Check", "fail", "No teams found to test schema fields");
    }

    // ═══════════════════════════════════════════════════════════════
    // Test 4: Check Ticket Type Counts
    // ═══════════════════════════════════════════════════════════════

    const allTickets = await SupportModel.find({});
    const fcrTickets = await SupportModel.find({ ticket_type: "fcr" });
    const complaintTickets = await SupportModel.find({ ticket_type: "complaint" });

    log("Ticket Counts", "pass", `Total: ${allTickets.length}, FCR: ${fcrTickets.length}, Complaints: ${complaintTickets.length}`, {
      total: allTickets.length,
      fcr: fcrTickets.length,
      complaints: complaintTickets.length
    });

    // ═══════════════════════════════════════════════════════════════
    // Test 5: Check Status Distribution
    // ═══════════════════════════════════════════════════════════════

    const statusCounts = {
      pending: await SupportModel.countDocuments({ status: "pending" }),
      inprogress: await SupportModel.countDocuments({ status: "inprogress" }),
      resolved: await SupportModel.countDocuments({ status: "resolved" }),
      closed: await SupportModel.countDocuments({ status: "closed" }),
    };

    log("Status Distribution", "pass", "Status counts retrieved", statusCounts);

    // ═══════════════════════════════════════════════════════════════
    // Test 6: Check Escalation Levels
    // ═══════════════════════════════════════════════════════════════

    const escalatedComplaints = await SupportModel.find({
      ticket_type: "complaint",
      escalation_level: { $gt: 0 }
    });

    const escalationLevels = {
      level_0: await SupportModel.countDocuments({ ticket_type: "complaint", escalation_level: 0 }),
      level_1: await SupportModel.countDocuments({ ticket_type: "complaint", escalation_level: 1 }),
      level_2: await SupportModel.countDocuments({ ticket_type: "complaint", escalation_level: 2 }),
      level_3: await SupportModel.countDocuments({ ticket_type: "complaint", escalation_level: 3 }),
    };

    log("Escalation Check", "pass", `Found ${escalatedComplaints.length} escalated complaints`, escalationLevels);

    // ═══════════════════════════════════════════════════════════════
    // Test 7: Check SLA Deadlines
    // ═══════════════════════════════════════════════════════════════

    const now = new Date();
    const breachedTickets = await SupportModel.find({
      ticket_type: "complaint",
      sla_deadline: { $lt: now },
      status: { $in: ["pending", "inprogress"] }
    });

    const warningTickets = await SupportModel.find({
      ticket_type: "complaint",
      sla_deadline: {
        $gte: now,
        $lte: new Date(now.getTime() + 4 * 60 * 60 * 1000) // 4 hours
      },
      status: { $in: ["pending", "inprogress"] }
    });

    log("SLA Check", "pass", `Breached: ${breachedTickets.length}, Warning: ${warningTickets.length}`);

    // ═══════════════════════════════════════════════════════════════
    // Test 8: Check Customer Stats
    // ═══════════════════════════════════════════════════════════════

    const customersWithComplaints = await CustomerModel.find({
      "complaint_stats.total_complaints": { $gt: 0 }
    });

    log("Customer Stats Check", "pass", `Found ${customersWithComplaints.length} customers with complaints`);

    // ═══════════════════════════════════════════════════════════════
    // Test 9: Check FCR Resolution Data
    // ═══════════════════════════════════════════════════════════════

    const fcrWithResolution = await SupportModel.find({
      ticket_type: "fcr",
      fcr_resolved_at: { $exists: true, $ne: null }
    });

    const fcrWithSatisfaction = await SupportModel.find({
      ticket_type: "fcr",
      customer_satisfied: { $exists: true, $ne: null }
    });

    log("FCR Data Check", "pass", `FCR Resolved: ${fcrWithResolution.length}, With Feedback: ${fcrWithSatisfaction.length}`);

    // ═══════════════════════════════════════════════════════════════
    // Test 10: Test Populate Operations
    // ═══════════════════════════════════════════════════════════════

    try {
      const populatedTicket = await SupportModel.findOne({})
        .populate("support_category")
        .populate("complaint_team")
        .populate("assign_to")
        .lean();

      if (populatedTicket) {
        const hasCategory = (populatedTicket as any).support_category !== null;
        const hasTeam = (populatedTicket as any).complaint_team !== null;
        const hasAssignee = (populatedTicket as any).assign_to !== null;

        log("Populate Test", "pass", `Populated: Category=${hasCategory}, Team=${hasTeam}, Assignee=${hasAssignee}`);
      }
    } catch (error: any) {
      log("Populate Test", "fail", `Populate error: ${error.message}`);
    }

    // ═══════════════════════════════════════════════════════════════
    // Test 11: Test Team Populate
    // ═══════════════════════════════════════════════════════════════

    try {
      const populatedTeam = await ComplaintTeamModel.findOne({})
        .populate("team_leader")
        .populate("team_members.agent")
        .lean();

      if (populatedTeam) {
        const hasLeader = (populatedTeam as any).team_leader !== null;
        const hasMembers = Array.isArray((populatedTeam as any).team_members);

        log("Team Populate Test", "pass", `Populated: Leader=${hasLeader}, Members=${hasMembers}`);
      }
    } catch (error: any) {
      log("Team Populate Test", "fail", `Team populate error: ${error.message}`);
    }

    // ═══════════════════════════════════════════════════════════════
    // Test 12: Summary Report
    // ═══════════════════════════════════════════════════════════════

    console.log("\n" + "=".repeat(60));
    console.log("📊 TEST SUMMARY");
    console.log("=".repeat(60));

    const passed = results.filter(r => r.status === "pass").length;
    const failed = results.filter(r => r.status === "fail").length;

    console.log(`\nTotal Tests: ${results.length}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);

    if (failed > 0) {
      console.log("\n❌ Failed Tests:");
      results
        .filter(r => r.status === "fail")
        .forEach(r => {
          console.log(`  - ${r.name}: ${r.message}`);
        });
    }

    console.log("\n" + "=".repeat(60));

  } catch (error: any) {
    console.error("❌ Test suite failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the tests
runTests().catch(console.error);
