"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Save,
  X,
  Check,
  UserCheck,
  UserX,
  Banknote,
  Shield,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { employeeRequestService, EmployeeRequest, ApproveRequestData } from "../service/employeeRequestService";
import { RequestDetailsCard } from "./RequestDetailsCard";
import { IRole } from "@/features/admin/role/types/role.types";
import { cn } from "@/lib/utils";

// Form validation schema
const approveRequestSchema = z.object({
  assignedRole: z.string().optional(),
  basicSalary: z.number().optional(),
  employee_id: z
    .string()
    .trim()
    .min(1, "Employee ID is required")
    .optional(),
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().max(500, "Rejection reason cannot exceed 500 characters").optional(),
}).refine((data) => {
  // If approving, assignedRole, basicSalary and employee ID are required
  if (data.status === "approved") {
    if (!data.assignedRole || data.assignedRole.length === 0) {
      return false;
    }
    if (data.basicSalary === undefined || data.basicSalary === null) {
      return false;
    }
    if (!data.employee_id || data.employee_id.trim().length === 0) {
      return false;
    }
  }
  return true;
}, {
  message: "Please select a role and enter salary for approval",
}).refine((data) => {
  if (data.status === "rejected") {
    return data.rejectionReason && data.rejectionReason.length > 0;
  }
  return true;
}, {
  message: "Please provide a reason for rejection",
  path: ["rejectionReason"],
});

type ApproveRequestForm = z.infer<typeof approveRequestSchema>;

interface ApproveRequestPageProps {
  requestId: string;
  initialRequest?: EmployeeRequest;
  roles?: IRole[];
}

export default function ApproveRequestPage({
  requestId,
  initialRequest,
  roles = [],
}: ApproveRequestPageProps) {
  const router = useRouter();
  const [request, setRequest] = useState<EmployeeRequest | undefined>(
    initialRequest
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ApproveRequestForm>({
    resolver: zodResolver(approveRequestSchema),
    defaultValues: {
      assignedRole: "",
      basicSalary: 0,
      employee_id: "",
      status: "approved",
      rejectionReason: "",
    },
  });

  const selectedStatus = form.watch("status");

  // Fetch request data if not provided
  useEffect(() => {
    if (!initialRequest) {
      const fetchRequest = async () => {
        setIsLoading(true);
        try {
          const response = await employeeRequestService.getById(requestId);
          if (response.success && response.data) {
            setRequest(response.data);
          }
        } catch (err: any) {
          toast.error(err.message || "Failed to fetch request details");
          router.push("/admin/user-management/employee-requests");
        } finally {
          setIsLoading(false);
        }
      };

      fetchRequest();
    }
  }, [requestId, initialRequest, router]);

  const onSubmit = async (data: ApproveRequestForm) => {
    if (!request) return;

    setIsSubmitting(true);
    try {
      const submitData: ApproveRequestData = {
        assignedRole: data.assignedRole,
        basicSalary: data.basicSalary,
        employee_id: data.employee_id?.trim(),
        status: data.status,
        rejectionReason: data.rejectionReason,
      };

      const response = await employeeRequestService.approveRequest(
        requestId,
        submitData
      );

      if (response.success) {
        toast.success(
          response.message ||
            (data.status === "approved"
              ? "Request approved successfully! Admin account created."
              : "Request rejected.")
        );
        router.push("/admin/user-management/employee-requests");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to process request");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-gray-600 mt-4">Loading request details...</p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center text-gray-500">
          <p className="text-lg">Request not found</p>
        </div>
      </div>
    );
  }

  // Check if request is already processed
  const isProcessed = request.status !== "pending";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/user-management/employee-requests">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Requests
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {isProcessed ? "Request Details" : "Review Application"}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {request.fullName} - {request.positionApplied}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Request Details */}
        <div className="lg:col-span-2">
          <RequestDetailsCard request={request} showFullDetails={true} />
        </div>

        {/* Right Column - Approval Form */}
        {!isProcessed && (
          <div className="lg:col-span-1">
            <Card className="border border-gray-200 shadow-sm sticky top-4">
              <CardHeader className="bg-gray-50/50 border-b border-gray-200">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Approval Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {/* Status Selection - Move to top */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Action *
                    </Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => form.setValue("status", "approved")}
                        className={cn(
                          "flex items-center justify-center gap-2 p-3 border-2 rounded-lg transition-all",
                          selectedStatus === "approved"
                            ? "border-green-500 bg-green-50 text-green-700"
                            : "border-gray-200 hover:border-green-300 hover:bg-green-50/50"
                        )}
                      >
                        <Check className="h-5 w-5" />
                        <span className="font-medium">Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => form.setValue("status", "rejected")}
                        className={cn(
                          "flex items-center justify-center gap-2 p-3 border-2 rounded-lg transition-all",
                          selectedStatus === "rejected"
                            ? "border-red-500 bg-red-50 text-red-700"
                            : "border-gray-200 hover:border-red-300 hover:bg-red-50/50"
                        )}
                      >
                        <X className="h-5 w-5" />
                        <span className="font-medium">Reject</span>
                      </button>
                    </div>
                    <input type="hidden" {...form.register("status")} />
                  </div>

                  {/* Employee ID - Only for approval */}
                  {selectedStatus === "approved" && (
                    <div className="space-y-2">
                      <Label
                        htmlFor="employee_id"
                        className="text-sm font-medium text-gray-700"
                      >
                        Employee ID *
                      </Label>
                      <Input
                        id="employee_id"
                        type="text"
                        placeholder="e.g. EMP-001"
                        className={cn(
                          "bg-white",
                          form.formState.errors.employee_id && "border-red-500"
                        )}
                        {...form.register("employee_id")}
                      />
                      <p className="text-xs text-gray-500">
                        A unique code for this employee — must not match any
                        existing employee ID
                      </p>
                      {form.formState.errors.employee_id && (
                        <p className="text-red-600 text-xs">
                          {form.formState.errors.employee_id.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Assigned Role - Only for approval */}
                  {selectedStatus === "approved" && (
                    <div className="space-y-2">
                      <Label
                        htmlFor="assignedRole"
                        className="text-sm font-medium text-gray-700"
                      >
                        Assigned Role *
                      </Label>
                      <Select
                        onValueChange={(value) =>
                          form.setValue("assignedRole", value)
                        }
                        defaultValue={form.getValues("assignedRole")}
                      >
                        <SelectTrigger
                          className={cn(
                            "bg-white",
                            form.formState.errors.assignedRole && "border-red-500"
                          )}
                        >
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((role) => (
                            <SelectItem key={String(role._id)} value={String(role._id)}>
                              {role.role_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.assignedRole && (
                        <p className="text-red-600 text-xs">
                          {form.formState.errors.assignedRole.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Basic Salary - Only for approval */}
                  {selectedStatus === "approved" && (
                    <div className="space-y-2">
                      <Label
                        htmlFor="basicSalary"
                        className="text-sm font-medium text-gray-700"
                      >
                        Basic Salary *
                      </Label>
                      <div className="relative">
                        <Banknote className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="basicSalary"
                          type="number"
                          placeholder="Enter monthly salary"
                          className={cn(
                            "pl-10 bg-white",
                            form.formState.errors.basicSalary && "border-red-500"
                          )}
                          {...form.register("basicSalary", {
                            valueAsNumber: true,
                          })}
                        />
                      </div>
                      <p className="text-xs text-gray-500">
                        This will be used for agent incentive calculations
                      </p>
                      {form.formState.errors.basicSalary && (
                        <p className="text-red-600 text-xs">
                          {form.formState.errors.basicSalary.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Rejection Reason - Only for rejection */}
                  {selectedStatus === "rejected" && (
                    <div className="space-y-2">
                      <Label
                        htmlFor="rejectionReason"
                        className="text-sm font-medium text-gray-700"
                      >
                        Rejection Reason *
                      </Label>
                      <Textarea
                        id="rejectionReason"
                        placeholder="Please provide a reason for rejection..."
                        className={cn(
                          "min-h-[100px] bg-white resize-none",
                          form.formState.errors.rejectionReason && "border-red-500"
                        )}
                        {...form.register("rejectionReason")}
                      />
                      {form.formState.errors.rejectionReason && (
                        <p className="text-red-600 text-xs">
                          {form.formState.errors.rejectionReason.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2 space-y-2">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className={
                        selectedStatus === "approved"
                          ? "w-full bg-green-600 hover:bg-green-700"
                          : "w-full bg-red-600 hover:bg-red-700"
                      }
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Processing...</span>
                        </span>
                      ) : selectedStatus === "approved" ? (
                        <span className="flex items-center justify-center gap-2">
                          <UserCheck className="w-4 h-4" />
                          <span>Approve & Create Account</span>
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <UserX className="w-4 h-4" />
                          <span>Reject Request</span>
                        </span>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        router.push("/admin/user-management/employee-requests")
                      }
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Processed Request Message */}
        {isProcessed && (
          <div className="lg:col-span-1">
            <Card className="border border-gray-200 shadow-sm sticky top-4">
              <CardHeader className="bg-gray-50/50 border-b border-gray-200">
                <CardTitle className="text-lg">Request Status</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                    {request.status === "approved" ? (
                      <Check className="h-8 w-8 text-green-600" />
                    ) : (
                      <X className="h-8 w-8 text-red-600" />
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {request.status === "approved"
                      ? "Request Approved"
                      : "Request Rejected"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {request.status === "approved"
                      ? "An admin account has been created for this applicant."
                      : "This request has been rejected."}
                  </p>
                </div>

                {request.rejectionReason && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Rejection Reason:</p>
                    <p className="text-sm text-gray-900">
                      {request.rejectionReason}
                    </p>
                  </div>
                )}

                {request.basicSalary && (
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Basic Salary:</p>
                    <p className="text-sm font-semibold text-green-900">
                      ৳{request.basicSalary.toLocaleString()}
                    </p>
                  </div>
                )}

                <Link
                  href="/admin/user-management/employee-requests"
                  className="block"
                >
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      router.push("/admin/user-management/employee-requests")
                    }
                  >
                    Back to Requests
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
