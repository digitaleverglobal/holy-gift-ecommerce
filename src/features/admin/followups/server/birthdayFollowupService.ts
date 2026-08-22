import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { FollowUpModel } from "../schema/followUpSchema";
import { AdminModel } from "@/database/models";
import { Types } from "mongoose";

// ═══════════════════════════════════════════════════════════════
// 🎂 Birthday Follow-up Service
// ═══════════════════════════════════════════════════════════════

/**
 * Configuration for birthday follow-up checks
 */
const BIRTHDAY_CONFIG = {
  // How many days before birthday to create follow-up
  DAYS_BEFORE: 3,
  // Maximum number of birthday follow-ups to process in one batch
  BATCH_SIZE: 100,
} as const;

/**
 * Result interface for birthday check operations
 */
export interface BirthdayCheckResult {
  success: boolean;
  processed: number;
  created: number;
  skipped: number;
  errors: number;
  details: string[];
  upcomingBirthdays: Array<{
    customerId: string;
    customerName: string;
    phone: string;
    birthday: Date;
    daysUntil: number;
  }>;
}

/**
 * Get upcoming birthdays within the specified days window
 * @param daysAhead - Number of days to look ahead (default: BIRTHDAY_CONFIG.DAYS_BEFORE)
 * @returns Array of customers with upcoming birthdays
 */
export async function getUpcomingBirthdays(daysAhead: number = BIRTHDAY_CONFIG.DAYS_BEFORE) {
  try {
    await connectToDatabase();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + daysAhead);

    // Find customers with birthdays in the next N days
    // We need to check month and day components, ignoring the year
    const customers = await CustomerModel.find({
      date_of_birth: { $exists: true, $ne: null },
      status: { $in: ["active", "inactive"] }, // Exclude blocked/blacklisted
    }).lean();

    // Filter customers whose birthday falls within the date range
    const upcomingBirthdays = customers.filter((customer) => {
      if (!customer.date_of_birth) return false;

      const dob = new Date(customer.date_of_birth);
      const currentYear = today.getFullYear();

      // Create birthday for current year
      let birthdayThisYear = new Date(currentYear, dob.getMonth(), dob.getDate());
      birthdayThisYear.setHours(0, 0, 0, 0);

      // If birthday has passed this year, check next year
      if (birthdayThisYear < today) {
        birthdayThisYear = new Date(currentYear + 1, dob.getMonth(), dob.getDate());
        birthdayThisYear.setHours(0, 0, 0, 0);
      }

      // Check if birthday is within the window
      return birthdayThisYear >= today && birthdayThisYear <= endDate;
    });

    // Calculate days until birthday and sort by proximity
    const birthdayList = upcomingBirthdays.map((customer) => {
      const dob = new Date(customer.date_of_birth!);
      const currentYear = today.getFullYear();

      let birthdayThisYear = new Date(currentYear, dob.getMonth(), dob.getDate());
      birthdayThisYear.setHours(0, 0, 0, 0);

      if (birthdayThisYear < today) {
        birthdayThisYear = new Date(currentYear + 1, dob.getMonth(), dob.getDate());
        birthdayThisYear.setHours(0, 0, 0, 0);
      }

      const daysUntil = Math.ceil(
        (birthdayThisYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        customerId: customer._id.toString(),
        customerName: customer.name || "Unknown",
        phone: customer.phone,
        birthday: birthdayThisYear,
        daysUntil,
      };
    });

    // Sort by days until birthday (nearest first)
    birthdayList.sort((a, b) => a.daysUntil - b.daysUntil);

    return birthdayList;
  } catch (error) {
    console.error("Error getting upcoming birthdays:", error);
    throw error;
  }
}

/**
 * Check if a birthday follow-up already exists for a customer
 * @param customerId - The customer ID to check
 * @param scheduleDate - The scheduled date for the follow-up
 * @returns Boolean indicating if follow-up exists
 */
export async function hasExistingBirthdayFollowUp(
  customerId: string,
  scheduleDate: Date
): Promise<boolean> {
  try {
    await connectToDatabase();

    const existing = await FollowUpModel.findOne({
      customer_id: new Types.ObjectId(customerId),
      is_birthday_followup: true,
      schedule_date: {
        $gte: new Date(scheduleDate).setHours(0, 0, 0, 0),
        $lt: new Date(scheduleDate).setHours(23, 59, 59, 999),
      },
    });

    return !!existing;
  } catch (error) {
    console.error("Error checking existing birthday follow-up:", error);
    return false;
  }
}

/**
 * Create a birthday follow-up for a customer
 * @param customer - Customer object with ID, name, phone, and birthday
 * @param assignedTo - Optional employee ID to assign the follow-up to
 * @returns Created follow-up object or null
 */
export async function createBirthdayFollowUp(
  customer: {
    customerId: string;
    customerName: string;
    phone: string;
    birthday: Date;
    daysUntil: number;
  },
  assignedTo?: Types.ObjectId
) {
  try {
    await connectToDatabase();

    // Schedule the follow-up for the birthday (or a few days before based on config)
    // We schedule it for the actual birthday date for now
    const scheduleDate = new Date(customer.birthday);

    // Check if follow-up already exists
    const exists = await hasExistingBirthdayFollowUp(customer.customerId, scheduleDate);
    if (exists) {
      return { success: false, reason: "Follow-up already exists" };
    }

    // Create the follow-up
    const followUp = await FollowUpModel.create({
      customer_id: new Types.ObjectId(customer.customerId),
      phone: customer.phone,
      schedule_date: scheduleDate,
      status: "listed",
      is_birthday_followup: true,
      birthday_alert_sent: false,
      birthday_alert_date: scheduleDate,
      assigned_to: assignedTo || null,
      assigned_at: assignedTo ? new Date() : undefined,
      notes: [
        {
          text: `🎂 Birthday Follow-up: ${customer.customerName}'s birthday is in ${customer.daysUntil} day(s)!`,
          added_by: assignedTo || undefined,
          added_at: new Date(),
        },
      ],
    });

    return { success: true, followUp };
  } catch (error) {
    console.error("Error creating birthday follow-up:", error);
    return { success: false, error };
  }
}

/**
 * Main function to check birthdays and generate follow-ups
 * This should be called by a scheduled job (cron) daily
 * @returns Birthday check results
 */
export async function checkAndCreateBirthdayFollowUps(
  options?: {
    daysAhead?: number;
    createFollowUps?: boolean;
    assignToAllEmployees?: boolean;
  }
): Promise<BirthdayCheckResult> {
  const result: BirthdayCheckResult = {
    success: false,
    processed: 0,
    created: 0,
    skipped: 0,
    errors: 0,
    details: [],
    upcomingBirthdays: [],
  };

  try {
    await connectToDatabase();

    const daysAhead = options?.daysAhead ?? BIRTHDAY_CONFIG.DAYS_BEFORE;
    const shouldCreate = options?.createFollowUps ?? true;

    // Get upcoming birthdays
    const upcomingBirthdays = await getUpcomingBirthdays(daysAhead);
    result.upcomingBirthdays = upcomingBirthdays;
    result.processed = upcomingBirthdays.length;

    result.details.push(
      `Found ${upcomingBirthdays.length} upcoming birthdays in the next ${daysAhead} day(s)`
    );

    if (upcomingBirthdays.length === 0) {
      result.success = true;
      result.details.push("No birthdays to process");
      return result;
    }

    // Get all active employees for assignment (if enabled)
    let employeeIds: Types.ObjectId[] = [];
    if (options?.assignToAllEmployees) {
      const employees = await AdminModel.find({
        role: { $ne: "superadmin" },
        status: "active",
      }).select("_id");
      employeeIds = employees.map((e) => e._id);
      result.details.push(`Found ${employeeIds.length} active employees for assignment`);
    }

    // Create follow-ups for each birthday
    for (const birthday of upcomingBirthdays) {
      try {
        if (!shouldCreate) {
          result.skipped++;
          result.details.push(`Skipped creating follow-up for ${birthday.customerName} (dry run)`);
          continue;
        }

        // Assign to an employee if available, or leave unassigned
        const assignedTo =
          employeeIds.length > 0
            ? employeeIds[result.created % employeeIds.length] // Round-robin assignment
            : undefined;

        const createResult = await createBirthdayFollowUp(birthday, assignedTo);

        if (createResult.success) {
          result.created++;
          result.details.push(
            `Created birthday follow-up for ${birthday.customerName} (${birthday.daysUntil} days until birthday)`
          );
        } else if (createResult.reason === "Follow-up already exists") {
          result.skipped++;
          result.details.push(
            `Follow-up already exists for ${birthday.customerName}`
          );
        } else {
          result.errors++;
          result.details.push(
            `Failed to create follow-up for ${birthday.customerName}: ${createResult.error || "Unknown error"}`
          );
        }
      } catch (error) {
        result.errors++;
        result.details.push(
          `Error processing ${birthday.customerName}: ${error}`
        );
      }
    }

    result.success = true;
    result.details.push(
      `Birthday follow-up check complete: ${result.created} created, ${result.skipped} skipped, ${result.errors} errors`
    );

    return result;
  } catch (error) {
    console.error("Error in checkAndCreateBirthdayFollowUps:", error);
    result.success = false;
    result.details.push(`Fatal error: ${error}`);
    return result;
  }
}

/**
 * Get today's birthdays (birthdays happening today)
 * Useful for sending same-day birthday greetings/alerts
 * @returns Array of customers with birthdays today
 */
export async function getTodaysBirthdays() {
  try {
    await connectToDatabase();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const customers = await CustomerModel.find({
      date_of_birth: { $exists: true, $ne: null },
      status: { $in: ["active", "inactive"] },
    }).lean();

    // Filter for birthdays today
    const todaysBirthdays = customers.filter((customer) => {
      if (!customer.date_of_birth) return false;

      const dob = new Date(customer.date_of_birth);
      const currentYear = today.getFullYear();

      const birthdayThisYear = new Date(currentYear, dob.getMonth(), dob.getDate());
      birthdayThisYear.setHours(0, 0, 0, 0);

      return birthdayThisYear.getTime() === today.getTime();
    });

    return todaysBirthdays.map((customer) => ({
      customerId: customer._id.toString(),
      customerName: customer.name || "Unknown",
      phone: customer.phone,
      email: customer.email,
    }));
  } catch (error) {
    console.error("Error getting today's birthdays:", error);
    throw error;
  }
}

/**
 * Send birthday notifications to employees and admins
 * This is a placeholder for future implementation of notification system
 * @param birthdays - Array of upcoming birthday information
 * @returns Notification result
 */
export async function sendBirthdayNotifications(
  birthdays: Array<{
    customerId: string;
    customerName: string;
    phone: string;
    birthday: Date;
    daysUntil: number;
  }>
) {
  try {
    // TODO: Implement actual notification system
    // This could include:
    // - In-app notifications
    // - Email notifications
    // - SMS notifications
    // - Slack/Teams notifications

    console.log(`🎂 Birthday Notifications: ${birthdays.length} upcoming birthdays`);

    for (const birthday of birthdays) {
      console.log(
        `- ${birthday.customerName} (${birthday.phone}): Birthday in ${birthday.daysUntil} day(s)`
      );
    }

    return {
      success: true,
      notified: birthdays.length,
      message: "Birthday notifications logged to console (replace with actual notification system)",
    };
  } catch (error) {
    console.error("Error sending birthday notifications:", error);
    return {
      success: false,
      notified: 0,
      error: String(error),
    };
  }
}

/**
 * Get statistics about birthday follow-ups
 * @returns Birthday follow-up statistics
 */
export async function getBirthdayFollowUpStats() {
  try {
    await connectToDatabase();

    const totalBirthdayFollowUps = await FollowUpModel.countDocuments({
      is_birthday_followup: true,
    });

    const pendingBirthdayFollowUps = await FollowUpModel.countDocuments({
      is_birthday_followup: true,
      status: "listed",
      schedule_date: { $gte: new Date() },
    });

    const completedBirthdayFollowUps = await FollowUpModel.countDocuments({
      is_birthday_followup: true,
      status: "done",
    });

    const withAlertsSent = await FollowUpModel.countDocuments({
      is_birthday_followup: true,
      birthday_alert_sent: true,
    });

    const customersWithBirthdays = await CustomerModel.countDocuments({
      date_of_birth: { $exists: true, $ne: null },
    });

    return {
      customersWithBirthdays,
      totalBirthdayFollowUps,
      pendingBirthdayFollowUps,
      completedBirthdayFollowUps,
      withAlertsSent,
      withoutAlerts: totalBirthdayFollowUps - withAlertsSent,
    };
  } catch (error) {
    console.error("Error getting birthday follow-up stats:", error);
    throw error;
  }
}
