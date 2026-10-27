import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AlreadyExistsError,
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { getServerAuthSession } from "@/lib/authOptions";
import { EmployeeRequestValidation } from "@/features/admin/employee-requests/validation/employee-request.validation";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import mongoose from "mongoose";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const approvalData = await validateRequestBody(
      request,
      EmployeeRequestValidation.approveRequestSchema
    );

    // Connect to database
    await connectToDatabase();

    const requestId = (await params).id;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      throw new NotFoundError("Invalid request ID");
    }

    // Find request
    const employeeRequest = await EmployeeRequestModel.findById(requestId);
    if (!employeeRequest) {
      throw new NotFoundError("Employee request not found");
    }

    // Check if request is already processed
    if (employeeRequest.status !== "pending") {
      throw new ValidationError(
        `This request has already been ${employeeRequest.status}.`
      );
    }

    // Handle rejection
    if (approvalData.status === "rejected") {
      employeeRequest.status = "rejected";
      employeeRequest.rejectionReason = approvalData.rejectionReason;
      employeeRequest.approvedBy = session.user.id;
      employeeRequest.approvedAt = new Date();
      await employeeRequest.save();

      return createSuccessResponse(
        {
          message: "Request rejected successfully",
          request: {
            id: employeeRequest._id,
            status: employeeRequest.status,
            rejectionReason: employeeRequest.rejectionReason,
          },
        },
        200
      );
    }

    // Handle approval - create admin account
    // First check if admin with this email already exists
    const existingAdmin = await AdminModel.findOne({
      email: employeeRequest.email,
    });
    if (existingAdmin) {
      throw new ValidationError(
        "An account with this email already exists in the admin system. Please use a different approach."
      );
    }

    // The employee ID is required on approval and must be unique
    if (!approvalData.employee_id) {
      throw new ValidationError("Employee ID is required for approval");
    }
    const existingEmployeeId = await AdminModel.findOne({
      employee_id: approvalData.employee_id,
    });
    if (existingEmployeeId) {
      throw new AlreadyExistsError(
        `Employee ID "${approvalData.employee_id}" already exists`
      );
    }

    // Create new admin
    const newAdmin = new AdminModel({
      name: employeeRequest.fullName,
      email: employeeRequest.email,
      phone: employeeRequest.phone,
      address: employeeRequest.address,
      password: employeeRequest.password,
      image: employeeRequest.image,
      role: "admin",
      admin_role: approvalData.assignedRole,
      basic_salary: approvalData.basicSalary,
      employee_id: approvalData.employee_id,
      isActive: true,
    });

    await newAdmin.save();

    // Update request status
    employeeRequest.status = "approved";
    employeeRequest.assignedRole = approvalData.assignedRole;
    employeeRequest.basicSalary = approvalData.basicSalary;
    employeeRequest.approvedBy = session.user.id;
    employeeRequest.approvedAt = new Date();
    employeeRequest.createdAdminId = newAdmin._id;
    await employeeRequest.save();

    return createSuccessResponse(
      {
        message: "Request approved and admin account created successfully",
        admin: {
          id: newAdmin._id,
          name: newAdmin.name,
          email: newAdmin.email,
          role: newAdmin.role,
        },
        request: {
          id: employeeRequest._id,
          status: employeeRequest.status,
        },
      },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
