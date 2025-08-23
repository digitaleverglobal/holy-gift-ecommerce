"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Calendar,
  Mail,
  MapPin,
  Phone,
  Settings,
  Shield,
  User,
} from "lucide-react";
import { IAdmin } from "../../admins/types/admin.types";

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const getInitials = (name?: string) =>
  name
    ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "AD";

export default function AdminDetailsCard({
  adminDetails,
}: {
  adminDetails: IAdmin;
}) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Administrator Information
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile */}
          <div className="flex flex-col items-center text-center space-y-4">
            <Avatar className="h-24 w-24">
              <AvatarImage
                src={adminDetails.image || "/placeholder.svg"}
                alt={adminDetails.name}
              />
              <AvatarFallback className="text-lg">
                {getInitials(adminDetails.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-xl font-semibold">
                {adminDetails.name || "No Name Provided"}
              </h3>
              <Badge
                variant={adminDetails.isActive ? "default" : "secondary"}
                className="mt-2"
              >
                {adminDetails.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground mb-3">
              Contact Information
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{adminDetails.email}</span>
              </div>
              {adminDetails.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{adminDetails.phone}</span>
                </div>
              )}
              {adminDetails.address && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <span className="text-sm">{adminDetails.address}</span>
                </div>
              )}
            </div>
          </div>

          {/* Role & System */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground mb-3">
              Role & System
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Shield className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm font-medium capitalize">
                    {adminDetails.role}
                  </span>
                  {adminDetails.admin_role &&
                    typeof adminDetails.admin_role === "object" &&
                    "role_name" in adminDetails.admin_role && (
                      <p className="text-xs text-muted-foreground">
                        {
                          (adminDetails.admin_role as { role_name: string })
                            .role_name
                        }
                      </p>
                    )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm">Joined</span>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(String(adminDetails.createdAt))}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Settings className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm">Last Updated</span>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(String(adminDetails.updatedAt))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
