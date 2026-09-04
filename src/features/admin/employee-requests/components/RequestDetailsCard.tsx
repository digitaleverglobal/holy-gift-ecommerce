import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  IdCard,
  Briefcase,
  Building,
  FileText,
  Download,
} from "lucide-react";
import { format } from "date-fns";
import { EmployeeRequest } from "../service/employeeRequestService";
import { RequestStatusBadge } from "./RequestStatusBadge";

interface RequestDetailsCardProps {
  request: EmployeeRequest;
  showFullDetails?: boolean;
}

export function RequestDetailsCard({
  request,
  showFullDetails = true,
}: RequestDetailsCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="border border-gray-200 shadow-sm">
      <CardHeader className="border-b border-gray-200 bg-gray-50/50">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-gray-200">
              <AvatarImage src={request.image} alt={request.fullName} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-lg">
                {getInitials(request.fullName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg text-gray-900">
                {request.fullName}
              </CardTitle>
              <div className="flex items-center gap-2 mt-1">
                {showFullDetails && <RequestStatusBadge status={request.status} />}
                <Badge variant="outline" className="text-xs">
                  <IdCard className="h-3 w-3 mr-1" />
                  {request.positionApplied}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Contact Information */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">Contact Information</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm text-gray-900">{request.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm text-gray-900">{request.phone}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">Personal Information</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {request.dateOfBirth && (
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Date of Birth</p>
                  <p className="text-sm text-gray-900">
                    {format(new Date(request.dateOfBirth), "MMM dd, yyyy")}
                  </p>
                </div>
              </div>
            )}
            {request.nationalId && (
              <div className="flex items-start gap-3">
                <IdCard className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">National ID/Passport</p>
                  <p className="text-sm text-gray-900">{request.nationalId}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Address */}
        {request.address && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900">Address</h4>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
              <p className="text-sm text-gray-900">{request.address}</p>
            </div>
          </div>
        )}

        {/* Position Information */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">Position Information</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <Briefcase className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">Position Applied</p>
                <p className="text-sm text-gray-900">{request.positionApplied}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">Department</p>
                <p className="text-sm text-gray-900">{request.department}</p>
              </div>
            </div>
            {request.expectedJoiningDate && (
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Expected Joining Date</p>
                  <p className="text-sm text-gray-900">
                    {format(new Date(request.expectedJoiningDate), "MMM dd, yyyy")}
                  </p>
                </div>
              </div>
            )}
            {request.username && (
              <div className="flex items-start gap-3">
                <User className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Username</p>
                  <p className="text-sm text-gray-900">@{request.username}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CV Link */}
        {request.cvUrl && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900">Documents</h4>
            <a
              href={request.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700 hover:underline"
            >
              <FileText className="h-4 w-4" />
              <span>View CV/Resume</span>
              <Download className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Approval Details (if approved/rejected) */}
        {showFullDetails && request.status !== "pending" && (
          <div className="space-y-3 pt-4 border-t border-gray-200">
            <h4 className="text-sm font-semibold text-gray-900">Approval Details</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {request.assignedRole && (
                <div>
                  <p className="text-xs text-gray-500">Assigned Role</p>
                  <p className="text-sm text-gray-900">{request.assignedRole}</p>
                </div>
              )}
              {request.basicSalary !== undefined && request.basicSalary !== null && (
                <div>
                  <p className="text-xs text-gray-500">Basic Salary</p>
                  <p className="text-sm text-gray-900">
                    ৳{request.basicSalary.toLocaleString()}
                  </p>
                </div>
              )}
              {request.approvedAt && (
                <div>
                  <p className="text-xs text-gray-500">Processed Date</p>
                  <p className="text-sm text-gray-900">
                    {format(new Date(request.approvedAt), "MMM dd, yyyy")}
                  </p>
                </div>
              )}
            </div>
            {request.rejectionReason && (
              <div>
                <p className="text-xs text-gray-500">Rejection Reason</p>
                <p className="text-sm text-gray-900">{request.rejectionReason}</p>
              </div>
            )}
          </div>
        )}

        {/* Timestamps */}
        <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
          <p>Applied: {format(new Date(request.createdAt), "MMM dd, yyyy 'at' h:mm a")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
