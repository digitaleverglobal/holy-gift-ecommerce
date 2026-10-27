import { z } from "zod";

// Public registration validation schema
const createEmployeeRequestSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .min(11, "Phone number must be at least 11 characters")
    .max(15, "Phone number cannot exceed 15 characters"),
  dateOfBirth: z.string().refine((val) => {
    const date = new Date(val);
    const today = new Date();
    const minDate = new Date(today.getFullYear() - 70, today.getMonth(), today.getDate());
    const maxDate = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
    return !isNaN(date.getTime()) && date >= minDate && date <= maxDate;
  }, "Please enter a valid date of birth (must be between 16 and 70 years old)"),
  nationalId: z.string().optional(),
  address: z
    .string()
    .min(10, "Address must be at least 10 characters")
    .max(500, "Address cannot exceed 500 characters"),
  positionApplied: z.string().min(1, "Position applied is required"),
  department: z.string().min(1, "Department is required"),
  expectedJoiningDate: z.string().optional(),
  username: z
    .string()
    .regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3-30 characters (letters, numbers, underscore only)")
    .optional()
    .or(z.literal(""))
    .or(z.literal(undefined)),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  image: z.string().url("Image must be a valid URL").optional().or(z.literal("")),
  cvUrl: z.string().url("CV must be a valid URL").optional().or(z.literal("")),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Admin approval validation schema
const approveRequestSchema = z.object({
  assignedRole: z.string().optional(),
  basicSalary: z.number().optional(),
  employee_id: z.string().trim().optional(),
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().max(500, "Rejection reason cannot exceed 500 characters").optional(),
}).refine((data) => {
  // If approving, assignedRole, basicSalary and a unique employee ID are required
  if (data.status === "approved") {
    if (!data.assignedRole || data.assignedRole.length === 0) {
      return false;
    }
    if (data.basicSalary === undefined || data.basicSalary === null || data.basicSalary < 0) {
      return false;
    }
    if (!data.employee_id || data.employee_id.length === 0) {
      return false;
    }
  }
  return true;
}, {
  message: "Please select a role, enter salary and an employee ID for approval",
}).refine((data) => {
  if (data.status === "rejected") {
    return data.rejectionReason && data.rejectionReason.length > 0;
  }
  return true;
}, {
  message: "Please provide a reason for rejection",
  path: ["rejectionReason"],
});

export const EmployeeRequestValidation = {
  createEmployeeRequestSchema,
  approveRequestSchema,
};
