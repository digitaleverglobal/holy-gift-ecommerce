"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Save, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import type { z } from "zod";
import {
  CreateDeliveryPartnerData,
  DeliveryPartner,
} from "../types/deliveryPartners.types";
import { updateDeliveryPartnerSchema } from "../validation/deliveryPartners.validation";
import { updateDeliveryPartner } from "../lib/api/delivery-partnerMutations";

interface DeliveryPartnerEditDialogProps {
  partner: DeliveryPartner;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (partner: DeliveryPartner) => void;
}

type FormData = z.infer<typeof updateDeliveryPartnerSchema>;

export function DeliveryPartnerEditDialog({
  partner,
  open,
  onOpenChange,
  onUpdate,
}: DeliveryPartnerEditDialogProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Dynamically set defaultValues based on partner.name to match the schema
  const defaultValues = (() => {
    switch (partner.name) {
      case "Steadfast Delivery":
        return {
          name: partner.name,
          description: partner.description || "",
          icon: partner.icon || "",
          is_active: partner.is_active,
          api_key: partner.api_key || "",
          secret_key: partner.secret_key || "",
        };
      case "Redx":
        return {
          name: partner.name,
          description: partner.description || "",
          icon: partner.icon || "",
          is_active: partner.is_active,
          sandbox: partner.sandbox || false,
          access_token: partner.access_token || "",
        };
      case "Pathao":
        return {
          name: partner.name,
          description: partner.description || "",
          icon: partner.icon || "",
          is_active: partner.is_active,
          test_store_id: partner.test_store_id || "",
          store_id: partner.store_id || "",
          client_id: partner.client_id || "",
          client_secret: partner.client_secret || "",
          username: partner.username || "",
          password: partner.password || "",
        };
      default:
        throw new Error(`Unknown partner name: ${partner.name}`);
    }
  })();

  const form = useForm<FormData>({
    resolver: zodResolver(updateDeliveryPartnerSchema),
    defaultValues,
  });

  const onSubmit = async (data: FormData) => {
    try {
      setLoading(true);

      const cleanData = {
        name: partner.name,
        ...Object.fromEntries(
          Object.entries(data).filter(
            ([key, value]) =>
              key !== "name" && value !== "" && value !== undefined
          )
        ),
      } as Partial<CreateDeliveryPartnerData>;

      const response = await updateDeliveryPartner(partner._id, cleanData);

      // Update the parent component with the new data
      onUpdate(response.data);

      // Close the dialog
      onOpenChange(false);

      // Refresh the router to sync with server state
      router.refresh();

      toast.success("Delivery partner updated successfully");
    } catch (error: any) {
      console.error("Error updating delivery partner:", {
        message: error.message,
        errors: error.errors || error,
      });
      toast.error(
        error.message || "Failed to update delivery partner. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderCredentialFields = () => {
    switch (partner.name) {
      case "Steadfast Delivery":
        // Type assertion to narrow errors to Steadfast-specific fields
        const steadfastErrors = form.formState.errors as {
          api_key?: { message?: string };
          secret_key?: { message?: string };
        };
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="api_key">API Key *</Label>
              <Input
                id="api_key"
                {...form.register("api_key")}
                placeholder="Enter your Steadfast API key"
                type="password"
                required
              />
              {steadfastErrors.api_key && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {steadfastErrors.api_key.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="secret_key">Secret Key *</Label>
              <Input
                id="secret_key"
                {...form.register("secret_key")}
                placeholder="Enter your Steadfast secret key"
                type="password"
                required
              />
              {steadfastErrors.secret_key && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {steadfastErrors.secret_key.message}
                </p>
              )}
            </div>
          </div>
        );

      case "Redx":
        // Type assertion to narrow errors to Redx-specific fields
        const redxErrors = form.formState.errors as {
          access_token?: { message?: string };
          sandbox?: { message?: string };
        };
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-1">
                <Label htmlFor="sandbox">Sandbox Mode</Label>
                <p className="text-sm text-muted-foreground">
                  Enable for testing environment
                </p>
              </div>
              <Switch
                id="sandbox"
                checked={form.watch("sandbox")}
                onCheckedChange={(checked) => form.setValue("sandbox", checked)}
              />
              {redxErrors.sandbox && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {redxErrors.sandbox.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="access_token">Access Token *</Label>
              <Textarea
                id="access_token"
                {...form.register("access_token")}
                placeholder="Enter your Redx access token"
                className="min-h-[100px] max-w-2xl font-mono text-sm"
                required
              />
              {redxErrors.access_token && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {redxErrors.access_token.message}
                </p>
              )}
            </div>
          </div>
        );

      case "Pathao":
        // Type assertion to narrow errors to Pathao-specific fields
        const pathaoErrors = form.formState.errors as {
          test_store_id?: { message?: string };
          store_id?: { message?: string };
          client_id?: { message?: string };
          client_secret?: { message?: string };
          username?: { message?: string };
          password?: { message?: string };
        };
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="test_store_id">Test Store ID</Label>
                <Input
                  id="test_store_id"
                  {...form.register("test_store_id")}
                  placeholder="Test store ID (optional)"
                />
                {pathaoErrors.test_store_id && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.test_store_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="store_id">Store ID *</Label>
                <Input
                  id="store_id"
                  {...form.register("store_id")}
                  placeholder="Production store ID"
                  required
                />
                {pathaoErrors.store_id && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.store_id.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client_id">Client ID *</Label>
                <Input
                  id="client_id"
                  {...form.register("client_id")}
                  placeholder="Enter client ID"
                  required
                />
                {pathaoErrors.client_id && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.client_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_secret">Client Secret *</Label>
                <Input
                  id="client_secret"
                  {...form.register("client_secret")}
                  placeholder="Enter client secret"
                  type="password"
                  required
                />
                {pathaoErrors.client_secret && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.client_secret.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  {...form.register("username")}
                  placeholder="Enter username"
                  required
                />
                {pathaoErrors.username && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <Input
                  id="password"
                  {...form.register("password")}
                  placeholder="Enter password"
                  type="password"
                  required
                />
                {pathaoErrors.password && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {pathaoErrors.password.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {partner.icon && (
              <img
                src={partner.icon || "/placeholder.svg"}
                alt={partner.name}
                className="h-6 w-6 rounded object-contain"
              />
            )}
            Configure {partner.name}
          </DialogTitle>
          <DialogDescription>
            Update the configuration settings for {partner.name} delivery
            integration.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="credentials">Credentials</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                  <CardDescription>
                    General settings for the delivery partner
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      {...form.register("description")}
                      placeholder="Enter description for this delivery partner"
                      className="min-h-[80px]"
                      required
                    />
                    {form.formState.errors.description && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {form.formState.errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* <div className="space-y-2">
                    <Label htmlFor="icon">Icon URL</Label>
                    <Input
                      id="icon"
                      {...form.register("icon")}
                      placeholder="https://example.com/icon.png"
                      type="url"
                    />
                    {form.formState.errors.icon && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {form.formState.errors.icon.message}
                      </p>
                    )}
                  </div> */}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="credentials" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">API Credentials</CardTitle>
                  <CardDescription>
                    Configure the API credentials for {partner.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="">
                  {renderCredentialFields()}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Partner Settings</CardTitle>
                  <CardDescription>
                    Configure additional settings for this delivery partner
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <Label htmlFor="is_active">Active Status</Label>
                      <p className="text-sm text-muted-foreground">
                        Enable or disable this delivery partner
                      </p>
                    </div>
                    <Switch
                      id="is_active"
                      checked={form.watch("is_active")}
                      onCheckedChange={(checked) =>
                        form.setValue("is_active", checked)
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
