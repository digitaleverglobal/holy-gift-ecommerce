import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { EmployeeRequestValidation } from "@/features/admin/employee-requests/validation/employee-request.validation";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { createNotification } from "@/features/admin/notifications/server/notification-service";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const requestData = await validateRequestBody(
      request,
      EmployeeRequestValidation.createEmployeeRequestSchema,
    );

    // Connect to database
    await connectToDatabase();

    // Check if email already exists in EmployeeRequest
    const existingRequest = await EmployeeRequestModel.exists({
      email: requestData.email.toLowerCase(),
    });
    if (existingRequest) {
      throw new AlreadyExistsError(
        "A request with this email already exists. Please wait for approval or contact support.",
      );
    }

    // Check if email already exists in Admin collection
    const existingAdmin = await AdminModel.findOne({
      email: requestData.email,
    });
    if (existingAdmin) {
      throw new AlreadyExistsError(
        "An account with this email already exists. Please login instead.",
      );
    }

    // Remove confirmPassword from data before saving
    const { confirmPassword, ...dataToSave } = requestData;

    // Convert date strings to Date objects
    const processedData = {
      ...dataToSave,
      dateOfBirth: requestData.dateOfBirth
        ? new Date(requestData.dateOfBirth)
        : undefined,
      expectedJoiningDate: requestData.expectedJoiningDate
        ? new Date(requestData.expectedJoiningDate)
        : undefined,
    };

    // Create new employee request
    const newRequest = new EmployeeRequestModel(processedData);
    await newRequest.save();

    // Persist first, then broadcast. A Redis/SSE outage must never lose the event.
    try {
      await createNotification({
        type: "employee_request.created",
        title: "New employee request",
        message: `${newRequest.fullName} submitted an employee registration request.`,
        link: "/admin/user-management/employee-requests",
        requiredPermission: PERMISSIONS.EMPLOYEE_REQUEST.VIEW,
        entityType: "employee_request",
        entityId: newRequest._id,
        metadata: { email: newRequest.email },
      });
    } catch (notificationError) {
      // Notification delivery is secondary: never tell an applicant their
      // successful registration failed because the notification system is down.
      console.error("Employee request notification failed", notificationError);
    }

    return createSuccessResponse(
      {
        request: {
          id: newRequest._id,
          fullName: newRequest.fullName,
          email: newRequest.email,
          status: newRequest.status,
        },
        message:
          "Your application has been submitted successfully. We will review your application and get back to you soon.",
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
