/**
 * Debug script to check why team performance shows zeros
 */

import { connectToDatabase } from "../database/db";
import { SupportModel } from "../features/admin/support/support/schema/support.schema";
import { ComplaintTeamModel } from "../features/admin/support/complaintTeam/schema/complaintTeam.schema";

async function debugTeamPerformance() {
  try {
    await connectToDatabase();
    console.log("Connected to database\n");

    // 1. Get all teams
    const teams = await ComplaintTeamModel.find().lean();
    console.log(`Found ${teams.length} teams:\n`);

    for (const team of teams as any[]) {
      console.log(`Team: ${team.team_name} (${team.team_code})`);
      console.log(`  ID: ${team._id}`);
      console.log(`  Leader: ${team.team_leader}`);
      console.log(`  Members: ${team.team_members?.length || 0}`);
      console.log("");
    }

    // 2. Get recent complaints
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const recentComplaints = await SupportModel.find({
      ticket_type: "complaint",
      created_at: { $gte: todayStart }
    }).lean();

    console.log(`\nFound ${recentComplaints.length} complaints created today:\n`);

    for (const complaint of recentComplaints as any[]) {
      console.log(`Ticket: ${complaint.ticket_number}`);
      console.log(`  ID: ${complaint._id}`);
      console.log(`  Team ID: ${complaint.complaint_team}`);
      console.log(`  Team ID Type: ${typeof complaint.complaint_team}`);
      console.log(`  Status: ${complaint.status}`);
      console.log(`  Created: ${complaint.created_at}`);
      console.log(`  SLA Deadline: ${complaint.sla_deadline}`);
      console.log(`  Priority: ${complaint.priority} -> SLA: ${complaint.sla_priority}`);
      console.log("");
    }

    // 3. Check if team IDs match
    console.log("\n=== Checking Team ID Matching ===\n");

    for (const team of teams as any[]) {
      const teamId = team._id.toString();
      const matchingTickets = await SupportModel.find({
        complaint_team: teamId,
        ticket_type: "complaint",
        created_at: { $gte: todayStart }
      }).lean();

      console.log(`Team "${team.team_name}" (${teamId}):`);
      console.log(`  Tickets assigned: ${matchingTickets.length}`);

      if (matchingTickets.length > 0) {
        for (const ticket of matchingTickets as any[]) {
          console.log(`    - ${ticket.ticket_number} (${ticket.status})`);
        }
      } else {
        console.log(`    No tickets found`);

        // Check if there are tickets with different team ID format
        const ticketsWithAnyTeam = await SupportModel.find({
          complaint_team: { $exists: true, $ne: null },
          ticket_type: "complaint",
          created_at: { $gte: todayStart }
        }).lean();

        if (ticketsWithAnyTeam.length > 0) {
          console.log(`    But found ${ticketsWithAnyTeam.length} tickets with teams assigned:`);
          for (const ticket of ticketsWithAnyTeam as any[]) {
            const ticketTeamId = ticket.complaint_team?.toString();
            const matches = ticketTeamId === teamId;
            console.log(`      ${ticket.ticket_number}: team_id=${ticketTeamId} (matches: ${matches})`);
          }
        }
      }
      console.log("");
    }

  } catch (error) {
    console.error("Error:", error);
  } finally {
    process.exit(0);
  }
}

debugTeamPerformance();
