"use client";

import {
  Copy,
  ExternalLink,
  Calendar,
  Shield,
  Key,
  Building,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { toast } from "sonner";
import { DeliveryPartner } from "../types/deliveryPartners.types";

interface ViewDeliveryPartnerDialogProps {
  partner: DeliveryPartner | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewDeliveryPartnerDialog({
  partner,
  open,
  onOpenChange,
}: ViewDeliveryPartnerDialogProps) {
  if (!partner) return null;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const renderCredentials = () => {
    switch (partner.name) {
      case "Steadfast Delivery":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Key className="mr-2 h-5 w-5" />
                Steadfast Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    API Key
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.api_key
                        ? `${partner.api_key.substring(0, 8)}...`
                        : "Not set"}
                    </code>
                    {partner.api_key && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopy(partner.api_key!, "API Key")}
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Secret Key
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.secret_key
                        ? `${partner.secret_key.substring(0, 8)}...`
                        : "Not set"}
                    </code>
                    {partner.secret_key && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopy(partner.secret_key!, "Secret Key")
                        }
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case "Redx":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Shield className="mr-2 h-5 w-5" />
                Redx Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Access Token
                </label>
                <div className="flex items-center space-x-2">
                  <code className="flex-1 p-2 bg-muted rounded text-sm font-mono break-all">
                    {partner.access_token
                      ? `${partner.access_token.substring(0, 50)}...`
                      : "Not set"}
                  </code>
                  {partner.access_token && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleCopy(partner.access_token!, "Access Token")
                      }
                      className="cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted rounded">
                <span className="text-sm font-medium">Sandbox Mode</span>
                <Badge variant={partner.sandbox ? "secondary" : "default"}>
                  {partner.sandbox ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        );

      case "Pathao":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Building className="mr-2 h-5 w-5" />
                Pathao Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Store ID
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.store_id || "Not set"}
                    </code>
                    {partner.store_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopy(partner.store_id!, "Store ID")
                        }
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Test Store ID
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.test_store_id || "Not set"}
                    </code>
                    {partner.test_store_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopy(partner.test_store_id!, "Test Store ID")
                        }
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Client ID
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.client_id || "Not set"}
                    </code>
                    {partner.client_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopy(partner.client_id!, "Client ID")
                        }
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Username
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner.username || "Not set"}
                    </code>
                    {partner.username && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopy(partner.username!, "Username")
                        }
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Client Secret
                </label>
                <div className="flex items-center space-x-2">
                  <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                    {partner.client_secret
                      ? `${partner.client_secret.substring(0, 8)}...`
                      : "Not set"}
                  </code>
                  {partner.client_secret && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleCopy(partner.client_secret!, "Client Secret")
                      }
                      className="cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={partner.icon || "/placeholder.svg"}
                alt={partner.name}
              />
              <AvatarFallback>
                {partner.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="text-xl font-semibold">{partner.name}</div>
              <div className="text-sm text-muted-foreground">
                Delivery Partner Details
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Partner ID
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {partner._id}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopy(partner._id, "Partner ID")}
                      className="cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Status
                  </label>
                  <div>
                    <Badge
                      variant={partner.is_active ? "default" : "secondary"}
                      className="text-sm"
                    >
                      {partner.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Description
                </label>
                <p className="text-sm p-3 bg-muted rounded">
                  {partner.description}
                </p>
              </div>

              {partner.icon && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Icon URL
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono break-all">
                      {partner.icon}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(partner.icon, "_blank")}
                      className="cursor-pointer"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Credentials */}
          {renderCredentials()}

          {/* Timestamps */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Calendar className="mr-2 h-5 w-5" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Created At
                  </label>
                  <p className="text-sm p-2 bg-muted rounded">
                    {format(new Date(partner.created_at), "PPP p")}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Last Updated
                  </label>
                  <p className="text-sm p-2 bg-muted rounded">
                    {format(new Date(partner.updated_at), "PPP p")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
