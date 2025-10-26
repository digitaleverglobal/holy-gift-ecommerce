import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  IEmployeeDayLogSummary,
  IEmployeeDaySession,
} from "@/features/admin/EmployeeActivityLog/types/employeeDayLog.types";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const admin_id = searchParams.get("admin_id");
    const start_date = searchParams.get("start_date");
    const end_date = searchParams.get("end_date");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    // ✅ Build query filter
    const queryFilter: any = {
      $or: [
        { action_type: "login" },
        { action_type: "logout" },
        {
          action_type: "other",
          "metadata.actionSubType": "logout",
        },
      ],
    };

    // Add admin_id filter if provided
    if (admin_id) {
      queryFilter.user_id = admin_id;
    }

    // Add date filter if provided
    if (start_date && end_date) {
      queryFilter.created_at = {
        $gte: new Date(start_date),
        $lte: new Date(end_date),
      };
    }

    // ✅ Fetch all login/logout activities in the date range
    const activities = await ActivityLogModel.find(queryFilter)
      .populate({
        path: "user_id",
        select: "name email image",
        model: AdminModel,
      })
      .sort({ created_at: 1 }) // Sort chronologically
      .lean();

    console.log(activities);
    console.log("Activities found:", activities.length);

    // ✅ Extract employee info from populated data or fetch if needed
    const employeeMap = new Map();

    // If user_id is populated, use that data
    activities.forEach((activity) => {
      if (typeof activity.user_id === "object" && activity.user_id._id) {
        const employeeId = activity.user_id._id.toString();
        if (!employeeMap.has(employeeId)) {
          employeeMap.set(employeeId, {
            _id: activity.user_id._id,
            name: activity.user_id.name,
            email: activity.user_id.email,
            role: activity.role, // Get role from activity since it's not in populated user
            image: activity.user_id.image,
          });
        }
      }
    });

    // If no populated data or specific admin_id requested, fetch from database
    if (employeeMap.size === 0 || admin_id) {
      const employeeIds = [
        ...new Set(
          activities.map((a) => {
            return typeof a.user_id === "object"
              ? a.user_id._id.toString()
              : a.user_id.toString();
          })
        ),
      ];

      const employees = await AdminModel.find(
        admin_id ? { _id: admin_id } : { _id: { $in: employeeIds } }
      )
        .select("name email role image")
        .lean();

      employees.forEach((emp) => {
        employeeMap.set((emp._id as any).toString(), emp);
      });
    }

    if (employeeMap.size === 0) {
      return createSuccessResponse({
        data: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
        filters: {
          admin_id: admin_id || null,
          date: null,
          start_date: start_date || null,
          end_date: end_date || null,
        },
      });
    }

    console.log("Employee map size:", employeeMap.size);
    console.log("Employee map keys:", Array.from(employeeMap.keys()));

    // ✅ Process activities by employee and date
    const dayLogsMap = new Map<string, IEmployeeDayLogSummary>();

    // Group activities by employee and date
    const activitiesByEmployeeAndDate = new Map<string, Map<string, any[]>>();

    activities.forEach((activity) => {
      // Handle both populated and non-populated user_id
      const employeeId =
        typeof activity.user_id === "object"
          ? activity.user_id._id.toString()
          : activity.user_id.toString();
      const dateKey = new Date(activity.created_at).toISOString().split("T")[0];
      const employeeDateKey = `${employeeId}-${dateKey}`;

      if (!activitiesByEmployeeAndDate.has(employeeId)) {
        activitiesByEmployeeAndDate.set(employeeId, new Map());
      }

      const employeeDates = activitiesByEmployeeAndDate.get(employeeId)!;
      if (!employeeDates.has(dateKey)) {
        employeeDates.set(dateKey, []);
      }

      employeeDates.get(dateKey)!.push(activity);
    });

    console.log(
      "Activities by employee and date:",
      activitiesByEmployeeAndDate.size
    );
    for (const [empId, dates] of activitiesByEmployeeAndDate) {
      console.log(`Employee ${empId}:`, dates.size, "dates");
    }

    // Process each employee's activities
    for (const [employeeId, employeeDates] of activitiesByEmployeeAndDate) {
      console.log("Processing employee:", employeeId);
      const employee = employeeMap.get(employeeId);
      if (!employee) {
        console.log("Employee not found in map:", employeeId);
        continue;
      }

      for (const [dateKey, dayActivities] of employeeDates) {
        const sessions: IEmployeeDaySession[] = [];
        let currentSession: Partial<IEmployeeDaySession> | null = null;
        let sessionCounter = 1;

        let firstLoginTime: string | null = null;
        let lastLogoutTime: string | null = null;
        let totalWorkingMinutes = 0;
        let totalLogins = 0;
        let totalLogouts = 0;

        for (const activity of dayActivities) {
          const isLogin = activity.action_type === "login";
          const isLogout =
            activity.action_type === "logout" ||
            (activity.action_type === "other" &&
              activity.metadata?.actionSubType === "logout");

          if (isLogin) {
            totalLogins++;

            if (!firstLoginTime) {
              firstLoginTime = activity.created_at;
            }

            // Close previous session if it was incomplete
            if (currentSession && !currentSession.logoutTime) {
              currentSession.logoutTime = activity.created_at;
              currentSession.duration = calculateDuration(
                currentSession.loginTime!,
                currentSession.logoutTime!
              );
              currentSession.status = "incomplete";
              sessions.push(currentSession as IEmployeeDaySession);
              totalWorkingMinutes += currentSession.duration;
            }

            // Start new session
            currentSession = {
              sessionId: `session-${sessionCounter++}`,
              loginTime: activity.created_at,
              logoutTime: null,
              duration: 0,
              status: "active",
              ipAddress: activity.ip_address,
              userAgent: activity.user_agent,
              deviceInfo: activity.device_info,
              locationInfo: activity.location_info,
            };
          } else if (isLogout && currentSession) {
            totalLogouts++;
            lastLogoutTime = activity.created_at;

            currentSession.logoutTime = activity.created_at;
            currentSession.duration = calculateDuration(
              currentSession.loginTime!,
              currentSession.logoutTime!
            );
            currentSession.status = "completed";
            sessions.push(currentSession as IEmployeeDaySession);
            totalWorkingMinutes += currentSession.duration;
            currentSession = null;
          }
        }

        // Handle incomplete session (still active)
        if (currentSession && !currentSession.logoutTime) {
          const now = new Date();
          const sessionDate = new Date(currentSession.loginTime!);

          // Only consider as active if it's today
          const isToday = sessionDate.toDateString() === now.toDateString();

          if (isToday) {
            currentSession.duration = calculateDuration(
              currentSession.loginTime!,
              now.toISOString()
            );
            currentSession.status = "active";
            totalWorkingMinutes += currentSession.duration;
          } else {
            // If not today, mark as incomplete and assume logout at end of day
            const endOfDay = new Date(sessionDate);
            endOfDay.setHours(23, 59, 59, 999);
            currentSession.logoutTime = endOfDay.toISOString();
            currentSession.duration = calculateDuration(
              currentSession.loginTime!,
              currentSession.logoutTime
            );
            currentSession.status = "incomplete";
            totalWorkingMinutes += currentSession.duration;
            if (!lastLogoutTime) {
              lastLogoutTime = currentSession.logoutTime;
            }
          }

          sessions.push(currentSession as IEmployeeDaySession);
        }

        // Calculate stats
        const sessionDurations = sessions
          .map((s) => s.duration)
          .filter((d) => d > 0);
        const averageSessionDuration =
          sessionDurations.length > 0
            ? Math.round(
                sessionDurations.reduce((a, b) => a + b, 0) /
                  sessionDurations.length
              )
            : 0;
        const longestSessionDuration =
          sessionDurations.length > 0 ? Math.max(...sessionDurations) : 0;
        const shortestSessionDuration =
          sessionDurations.length > 0 ? Math.min(...sessionDurations) : 0;

        const dayLog: IEmployeeDayLogSummary = {
          employee: {
            _id: (employee._id as any).toString(),
            name: employee.name,
            email: employee.email,
            role: employee.role,
            image: employee.image,
          },
          date: dateKey,
          totalWorkingMinutes,
          totalSessions: sessions.length,
          firstLoginTime,
          lastLogoutTime,
          sessions,
          isCurrentlyActive: sessions.some((s) => s.status === "active"),
          stats: {
            totalLogins,
            totalLogouts,
            averageSessionDuration,
            longestSessionDuration,
            shortestSessionDuration,
          },
        };

        const employeeDateKey = `${employeeId}-${dateKey}`;
        dayLogsMap.set(employeeDateKey, dayLog);
      }
    }

    // Convert to array and sort by date (newest first)
    const dayLogs = Array.from(dayLogsMap.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    // Apply pagination
    const skip = (page - 1) * limit;
    const paginatedLogs = dayLogs.slice(skip, skip + limit);

    return createSuccessResponse({
      data: paginatedLogs,
      pagination: {
        page,
        limit,
        total: dayLogs.length,
        totalPages: Math.ceil(dayLogs.length / limit),
      },
      filters: {
        admin_id: admin_id || null,
        date: null,
        start_date: start_date || null,
        end_date: end_date || null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// Helper function to calculate duration in minutes
function calculateDuration(startTime: string, endTime: string): number {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60)); // Convert to minutes
}
