/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT NOTIFICATION SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Sending SLA warning notifications (50%, 75%, 90%)
 * 2. Sending escalation notifications
 * 3. Sending breach notifications
 * 4. Sending assignment notifications
 * 5. Customer communication notifications
 *
 * The notification system supports multiple channels:
 * - In-app notifications
 * - Email notifications
 * - SMS notifications (optional)
 * - Webhook notifications (for integrations)
 */

import { AdminModel } from "@/database/models";
import { ComplaintTeamModel } from "../../complaintTeam/schema/complaintTeam.schema";
import { sendEmail as sendEmailService } from "@/lib/email/emailService";
import { createNotification } from "@/features/admin/notifications/server/notification-service";
import { enqueueEmail } from "@/queues/emailQueue";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface NotificationRecipient {
  user_id: string;
  user_name: string;
  email?: string;
  phone?: string;
  role: string;
}

export interface SLAWarningNotificationData {
  complaint_id: string;
  ticket_number: string;
  customer_name: string;
  priority: string;
  category: string;
  warning_level: "first" | "second" | "critical";
  sla_deadline: Date;
  hours_remaining: number;
  percentage_elapsed: number;
  assigned_agent?: NotificationRecipient;
  team_lead?: NotificationRecipient;
  manager?: NotificationRecipient;
}

export interface EscalationNotificationData {
  complaint_id: string;
  ticket_number: string;
  customer_name: string;
  priority: string;
  escalation_reason: string;
  from_level: number;
  to_level: number;
  escalated_by: string;
  escalated_to: NotificationRecipient;
  previous_assignee?: NotificationRecipient;
}

export interface BreachNotificationData {
  complaint_id: string;
  ticket_number: string;
  customer_name: string;
  priority: string;
  category: string;
  sla_deadline: Date;
  breach_time: Date;
  hours_overdue: number;
  assigned_agent?: NotificationRecipient;
  team_lead?: NotificationRecipient;
}

export interface AssignmentNotificationData {
  complaint_id: string;
  ticket_number: string;
  customer_name: string;
  customer_number: string;
  priority: string;
  category: string;
  description: string;
  assigned_to: NotificationRecipient;
  assigned_by: NotificationRecipient;
  sla_deadline?: Date;
  team_name?: string;
}

export interface NotificationResult {
  success: boolean;
  notification_id?: string;
  channel: string;
  recipients_sent: number;
  errors?: string[];
}

// ═══════════════════════════════════════════════════════════════
// NOTIFICATION CHANNEL IMPLEMENTATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send an in-app notification
 * This creates a notification record in the database
 */
async function sendInAppNotification(
  recipientId: string,
  title: string,
  message: string,
  actionUrl?: string,
  metadata?: Record<string, unknown>,
): Promise<NotificationResult> {
  try {
    const event = metadata?.event
      ? String(metadata.event)
      : metadata?.warning_level
        ? `sla_warning.${String(metadata.warning_level)}`
        : "updated";
    const notification = await createNotification({
      type: `complaint.${event}`,
      title,
      message,
      link: actionUrl,
      recipientUserIds: [recipientId],
      entityType: "complaint",
      entityId:
        typeof metadata?.complaint_id === "string"
          ? metadata.complaint_id
          : undefined,
      metadata,
    });

    return {
      success: true,
      notification_id: notification._id,
      channel: "in-app",
      recipients_sent: 1,
    };
  } catch (error) {
    return {
      success: false,
      channel: "in-app",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

/**
 * Send an email notification
 * This integrates with the project's email service
 */
async function sendEmailNotification(
  recipientEmail: string,
  _recipientName: string,
  subject: string,
  htmlBody: string,
  textBody?: string,
): Promise<NotificationResult> {
  try {
    const result = await sendEmailService({
      to: recipientEmail,
      subject,
      html: htmlBody,
      text: textBody,
    });

    return {
      success: result.success,
      channel: "email",
      recipients_sent: result.success ? 1 : 0,
      errors: result.error ? [result.error] : undefined,
    };
  } catch (error) {
    return {
      success: false,
      channel: "email",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

/**
 * Send an SMS notification
 * This would integrate with an SMS service like Twilio
 */
async function sendSMSNotification(
  recipientPhone: string,
  message: string,
): Promise<NotificationResult> {
  try {
    // TODO: Integrate with SMS service
    // This is a placeholder for SMS integration

    console.log(
      `[SMS Notification] To: ${recipientPhone}, Message: ${message}`,
    );

    return {
      success: true,
      channel: "sms",
      recipients_sent: 1,
    };
  } catch (error) {
    return {
      success: false,
      channel: "sms",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// SLA WARNING NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send first warning notification (50% threshold)
 * Sent to the assigned agent
 */
export async function sendFirstWarningNotification(
  data: SLAWarningNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  if (!data.assigned_agent) {
    return [
      {
        success: false,
        channel: "all",
        recipients_sent: 0,
        errors: ["No assigned agent found"],
      },
    ];
  }

  const title = `SLA Warning: ${data.ticket_number}`;
  const message = `Complaint ${data.ticket_number} for ${data.customer_name} is at 50% of SLA time. ${data.hours_remaining.toFixed(1)} hours remaining.`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  // Send in-app notification
  results.push(
    await sendInAppNotification(
      data.assigned_agent.user_id,
      title,
      message,
      actionUrl,
      { complaint_id: data.complaint_id, warning_level: "first" },
    ),
  );

  // Send email notification
  if (data.assigned_agent.email) {
    const subject = `SLA Warning: ${data.ticket_number} - 50% Threshold Reached`;
    const htmlBody = `
      <h2>SLA Warning Notification</h2>
      <p><strong>Ticket:</strong> ${data.ticket_number}</p>
      <p><strong>Customer:</strong> ${data.customer_name}</p>
      <p><strong>Priority:</strong> ${data.priority}</p>
      <p><strong>Category:</strong> ${data.category}</p>
      <p><strong>Status:</strong> ${data.percentage_elapsed.toFixed(1)}% of SLA time elapsed</p>
      <p><strong>Time Remaining:</strong> ${data.hours_remaining.toFixed(1)} hours</p>
      <p><strong>SLA Deadline:</strong> ${data.sla_deadline.toLocaleString()}</p>
      <p>Please attend to this complaint promptly to avoid SLA breach.</p>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}">View Complaint</a></p>
    `;
    results.push(
      await sendEmailNotification(
        data.assigned_agent.email,
        data.assigned_agent.user_name,
        subject,
        htmlBody,
      ),
    );
  }

  return results;
}

/**
 * Send second warning notification (75% threshold)
 * Sent to the assigned agent AND team lead
 */
export async function sendSecondWarningNotification(
  data: SLAWarningNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const recipients = [data.assigned_agent, data.team_lead].filter(
    Boolean,
  ) as NotificationRecipient[];
  const title = `SLA Warning: ${data.ticket_number} - URGENT`;
  const message = `Complaint ${data.ticket_number} for ${data.customer_name} is at 75% of SLA time. Only ${data.hours_remaining.toFixed(1)} hours remaining. Immediate attention required.`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  for (const recipient of recipients) {
    // Send in-app notification
    results.push(
      await sendInAppNotification(
        recipient.user_id,
        title,
        message,
        actionUrl,
        { complaint_id: data.complaint_id, warning_level: "second" },
      ),
    );

    // Send email notification
    if (recipient.email) {
      const subject = `URGENT: SLA Warning - ${data.ticket_number} - 75% Threshold Reached`;
      const htmlBody = `
        <h2>URGENT SLA Warning Notification</h2>
        <p><strong>Ticket:</strong> ${data.ticket_number}</p>
        <p><strong>Customer:</strong> ${data.customer_name}</p>
        <p><strong>Priority:</strong> ${data.priority}</p>
        <p><strong>Status:</strong> ${data.percentage_elapsed.toFixed(1)}% of SLA time elapsed</p>
        <p><strong>Time Remaining:</strong> ${data.hours_remaining.toFixed(1)} hours</p>
        <p><strong>SLA Deadline:</strong> ${data.sla_deadline.toLocaleString()}</p>
        <p style="color: #c00;">This complaint requires immediate attention to avoid SLA breach.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}">View Complaint</a></p>
      `;
      results.push(
        await sendEmailNotification(
          recipient.email,
          recipient.user_name,
          subject,
          htmlBody,
        ),
      );
    }
  }

  return results;
}

/**
 * Send critical warning notification (90% threshold)
 * Sent to the assigned agent, team lead, AND manager
 */
export async function sendCriticalWarningNotification(
  data: SLAWarningNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const recipients = [data.assigned_agent, data.team_lead, data.manager].filter(
    Boolean,
  ) as NotificationRecipient[];
  const title = `CRITICAL: SLA Warning - ${data.ticket_number}`;
  const message = `Complaint ${data.ticket_number} for ${data.customer_name} is at 90% of SLA time. Only ${data.hours_remaining.toFixed(1)} hours remaining. CRITICAL - Immediate action required.`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  for (const recipient of recipients) {
    // Send in-app notification
    results.push(
      await sendInAppNotification(
        recipient.user_id,
        title,
        message,
        actionUrl,
        { complaint_id: data.complaint_id, warning_level: "critical" },
      ),
    );

    // Send email notification
    if (recipient.email) {
      const subject = `CRITICAL: SLA Warning - ${data.ticket_number} - 90% Threshold Reached`;
      const htmlBody = `
        <h2 style="color: #c00;">CRITICAL SLA Warning Notification</h2>
        <p><strong>Ticket:</strong> ${data.ticket_number}</p>
        <p><strong>Customer:</strong> ${data.customer_name}</p>
        <p><strong>Priority:</strong> ${data.priority}</p>
        <p><strong>Status:</strong> ${data.percentage_elapsed.toFixed(1)}% of SLA time elapsed</p>
        <p><strong>Time Remaining:</strong> ${data.hours_remaining.toFixed(1)} hours</p>
        <p><strong>SLA Deadline:</strong> ${data.sla_deadline.toLocaleString()}</p>
        <p style="color: #c00; font-weight: bold;">CRITICAL: This complaint will breach SLA within ${data.hours_remaining.toFixed(1)} hours.</p>
        <p>Immediate intervention is required. Please review and take action now.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}">View Complaint</a></p>
      `;
      results.push(
        await sendEmailNotification(
          recipient.email,
          recipient.user_name,
          subject,
          htmlBody,
        ),
      );
    }

    // Send SMS notification for critical warnings
    if (recipient.phone) {
      const smsMessage = `CRITICAL: ${data.ticket_number} - ${data.hours_remaining.toFixed(1)}h until SLA breach. Immediate action required. ${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}`;
      results.push(await sendSMSNotification(recipient.phone, smsMessage));
    }
  }

  return results;
}

/**
 * Send breach notification
 * Sent when SLA has been breached
 */
export async function sendBreachNotification(
  data: BreachNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const recipients = [data.assigned_agent, data.team_lead].filter(
    Boolean,
  ) as NotificationRecipient[];
  const title = `SLA BREACH: ${data.ticket_number}`;
  const message = `Complaint ${data.ticket_number} for ${data.customer_name} has breached SLA by ${data.hours_overdue.toFixed(1)} hours.`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  for (const recipient of recipients) {
    // Send in-app notification
    results.push(
      await sendInAppNotification(
        recipient.user_id,
        title,
        message,
        actionUrl,
        { complaint_id: data.complaint_id, event: "sla_breach" },
      ),
    );

    // Send email notification
    if (recipient.email) {
      const subject = `SLA BREACH: ${data.ticket_number} - Action Required`;
      const htmlBody = `
        <h2 style="color: #c00;">SLA Breach Notification</h2>
        <p><strong>Ticket:</strong> ${data.ticket_number}</p>
        <p><strong>Customer:</strong> ${data.customer_name}</p>
        <p><strong>Priority:</strong> ${data.priority}</p>
        <p><strong>SLA Deadline Was:</strong> ${data.sla_deadline.toLocaleString()}</p>
        <p><strong>Breach Time:</strong> ${data.breach_time.toLocaleString()}</p>
        <p><strong>Hours Overdue:</strong> ${data.hours_overdue.toFixed(1)} hours</p>
        <p style="color: #c00;">This complaint has breached its SLA. Immediate investigation and resolution is required.</p>
        <p>Please review and provide an escalation plan.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}">View Complaint</a></p>
      `;
      results.push(
        await sendEmailNotification(
          recipient.email,
          recipient.user_name,
          subject,
          htmlBody,
        ),
      );
    }

    // Send SMS notification for breaches
    if (recipient.phone) {
      const smsMessage = `SLA BREACH: ${data.ticket_number} - ${data.hours_overdue.toFixed(1)}h overdue. Immediate action required. ${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}`;
      results.push(await sendSMSNotification(recipient.phone, smsMessage));
    }
  }

  return results;
}

// ═══════════════════════════════════════════════════════════════
// ESCALATION NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send escalation notification
 * Sent when a complaint is escalated to a higher level
 */
export async function sendEscalationNotification(
  data: EscalationNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const levelNames = ["Agent", "Team Lead", "Manager", "Director"];
  const title = `Escalation: ${data.ticket_number} → Level ${data.to_level}`;
  const message = `Complaint ${data.ticket_number} has been escalated from ${levelNames[data.from_level]} to ${levelNames[data.to_level]}. Reason: ${data.escalation_reason}`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  // Notify the new assignee (escalated to)
  results.push(
    await sendInAppNotification(
      data.escalated_to.user_id,
      title,
      message,
      actionUrl,
      {
        complaint_id: data.complaint_id,
        event: "escalation",
        to_level: data.to_level,
      },
    ),
  );

  if (data.escalated_to.email) {
    const subject = `Escalation: ${data.ticket_number} - Assigned to You`;
    const htmlBody = `
      <h2>Complaint Escalation Notification</h2>
      <p><strong>Ticket:</strong> ${data.ticket_number}</p>
      <p><strong>Customer:</strong> ${data.customer_name}</p>
      <p><strong>Priority:</strong> ${data.priority}</p>
      <p><strong>Escalated By:</strong> ${data.escalated_by}</p>
      <p><strong>From Level:</strong> ${levelNames[data.from_level]}</p>
      <p><strong>To Level:</strong> ${levelNames[data.to_level]}</p>
      <p><strong>Reason:</strong> ${data.escalation_reason}</p>
      <p>This complaint has been escalated to you. Please review and take appropriate action.</p>
    `;
    await enqueueEmail({
      to: data.escalated_to.email,
      subject,
      html: htmlBody,
    });
    results.push({
      success: true,
      channel: "email-queue",
      recipients_sent: 1,
    });
  }

  // Notify the previous assignee if different from new assignee
  if (
    data.previous_assignee &&
    data.previous_assignee.user_id !== data.escalated_to.user_id
  ) {
    results.push(
      await sendInAppNotification(
        data.previous_assignee.user_id,
        `Escalation: ${data.ticket_number} - Reassigned`,
        `Complaint ${data.ticket_number} has been escalated to ${levelNames[data.to_level]}. It is no longer in your queue.`,
        actionUrl,
        { complaint_id: data.complaint_id, event: "escalation_reassigned" },
      ),
    );

    if (data.previous_assignee.email) {
      const subject = `Escalation: ${data.ticket_number} - Reassigned`;
      const htmlBody = `
        <h2>Complaint Reassignment Notification</h2>
        <p><strong>Ticket:</strong> ${data.ticket_number}</p>
        <p><strong>Customer:</strong> ${data.customer_name}</p>
        <p>This complaint has been escalated to ${levelNames[data.to_level]} and is no longer in your queue.</p>
        <p><strong>Reason:</strong> ${data.escalation_reason}</p>
      `;
      await enqueueEmail({
        to: data.previous_assignee.email,
        subject,
        html: htmlBody,
      });
      results.push({
        success: true,
        channel: "email-queue",
        recipients_sent: 1,
      });
    }
  }

  return results;
}

// ═══════════════════════════════════════════════════════════════
// ASSIGNMENT NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send assignment notification
 * Sent when a complaint is assigned to an agent
 */
export async function sendAssignmentNotification(
  data: AssignmentNotificationData,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const title = `New Assignment: ${data.ticket_number}`;
  const message = `You have been assigned complaint ${data.ticket_number} for ${data.customer_name}. Priority: ${data.priority}`;
  const actionUrl = `/admin/complaints/${data.complaint_id}`;

  // Send in-app notification
  results.push(
    await sendInAppNotification(
      data.assigned_to.user_id,
      title,
      message,
      actionUrl,
      { complaint_id: data.complaint_id, event: "assignment" },
    ),
  );

  // Send email notification
  if (data.assigned_to.email) {
    const subject = `New Assignment: ${data.ticket_number} - ${data.customer_name}`;
    const htmlBody = `
      <h2>New Complaint Assignment</h2>
      <p><strong>Ticket:</strong> ${data.ticket_number}</p>
      <p><strong>Customer:</strong> ${data.customer_name}</p>
      <p><strong>Phone:</strong> ${data.customer_number}</p>
      <p><strong>Priority:</strong> ${data.priority}</p>
      <p><strong>Category:</strong> ${data.category}</p>
      ${data.team_name ? `<p><strong>Team:</strong> ${data.team_name}</p>` : ""}
      ${data.sla_deadline ? `<p><strong>SLA Deadline:</strong> ${data.sla_deadline.toLocaleString()}</p>` : ""}
      <p><strong>Description:</strong></p>
      <p>${data.description}</p>
      <p>You have been assigned to this complaint. Please review and take appropriate action.</p>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}">View Complaint</a></p>
    `;
    results.push(
      await sendEmailNotification(
        data.assigned_to.email,
        data.assigned_to.user_name,
        subject,
        htmlBody,
      ),
    );
  }

  return results;
}

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get notification recipient from admin user ID
 */
export async function getNotificationRecipient(
  userId: string,
): Promise<NotificationRecipient | null> {
  try {
    const admin = (await AdminModel.findById(userId).lean()) as any;

    if (!admin) {
      return null;
    }

    return {
      user_id: admin._id?.toString() || userId,
      user_name: admin.name || "Unknown",
      email: admin.email || undefined,
      phone: admin.phone || undefined,
      role: admin.role || "admin",
    };
  } catch (error) {
    console.error("Error getting notification recipient:", error);
    return null;
  }
}

/**
 * Get team members as notification recipients
 */
export async function getTeamRecipients(
  teamId: string,
  roles?: ("team_leader" | "senior_agent" | "agent")[],
): Promise<NotificationRecipient[]> {
  try {
    const team = (await ComplaintTeamModel.findById(teamId)
      .populate("team_leader")
      .populate("team_members.agent")
      .lean()) as any;

    if (!team) {
      return [];
    }

    const recipients: NotificationRecipient[] = [];

    // Add team leader
    if (!roles || roles.includes("team_leader")) {
      const teamLeader = team.team_leader as any;
      if (teamLeader) {
        recipients.push({
          user_id: teamLeader._id?.toString() || teamLeader.toString(),
          user_name: teamLeader.name || "Unknown",
          email: teamLeader.email || undefined,
          phone: teamLeader.phone || undefined,
          role: teamLeader.role || "team_leader",
        });
      }
    }

    // Add team members based on role filter
    const teamMembers = team.team_members as any[];
    if (teamMembers && Array.isArray(teamMembers)) {
      for (const member of teamMembers) {
        if (member.active && member.agent) {
          const agent = member.agent as any;
          const memberRole = member.role_in_team || "agent";
          if (!roles || roles.includes(memberRole as any)) {
            recipients.push({
              user_id: agent._id?.toString() || member.agent?.toString() || "",
              user_name: agent.name || "Unknown",
              email: agent.email || undefined,
              phone: agent.phone || undefined,
              role: agent.role || memberRole,
            });
          }
        }
      }
    }

    return recipients;
  } catch (error) {
    console.error("Error getting team recipients:", error);
    return [];
  }
}
