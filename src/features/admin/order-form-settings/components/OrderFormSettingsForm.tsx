"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Settings, Check, Mail, MapPin } from "lucide-react";
import { OrderFormSettingsService } from "../services/orderFormSettingsService";
import {
  orderFormSettingsSchema,
  OrderFormSettingsFormData,
} from "../validation/orderFormSettingsValidation";
import { IOrderFormSettingsResponse } from "../types/orderFormSettingsTypes";
import { Checkbox } from "@/components/ui/checkbox";

interface OrderFormSettingsFormProps {
  initialData?: IOrderFormSettingsResponse | null;
}

export function OrderFormSettingsForm({
  initialData,
}: OrderFormSettingsFormProps) {
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<OrderFormSettingsFormData>({
    resolver: zodResolver(orderFormSettingsSchema),
    defaultValues: initialData?.data || {
      show_district: true,
      district_required: true,
      show_thana: true,
      thana_required: true,
      show_email: false,
      email_required: false,
    },
  });

  const { handleSubmit, watch, setValue } = form;

  // Watch form values for conditional rendering
  const showDistrict = watch("show_district");
  const showThana = watch("show_thana");
  const showEmail = watch("show_email");

  const onSubmit = async (data: OrderFormSettingsFormData) => {
    try {
      setIsSaving(true);

      // If field is not shown, it should not be required
      const finalData = {
        ...data,
        district_required: data.show_district ? data.district_required : false,
        thana_required: data.show_thana ? data.thana_required : false,
        email_required: data.show_email ? data.email_required : false,
      };

      const response = await OrderFormSettingsService.updateSettings(finalData);

      if (response.success) {
        toast.success("Order form settings updated successfully");
      } else {
        throw new Error("Failed to update settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Order Form Settings
        </h1>
        <p className="text-muted-foreground">
          Configure which fields to display in the customer order form and
          whether they are required.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {/* District Field Settings */}
          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-blue-600" />
                District Field
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show_district" className="text-base">
                    Show District Field
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Display district selection in the order form
                  </p>
                </div>
                <Checkbox
                  id="show_district"
                  checked={showDistrict}
                  onCheckedChange={(checked) =>
                    setValue("show_district", checked as boolean)
                  }
                />
              </div>

              {showDistrict && (
                <div className="flex bg-amber-100 border-amber-500 items-center justify-between pl-6 border-l-2 px-2 py-2 ">
                  <div className="space-y-0.5">
                    <Label htmlFor="district_required" className="text-base">
                      Make District Required
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Customer must select a district to place order
                    </p>
                  </div>
                  <Checkbox
                    id="district_required"
                    checked={watch("district_required")}
                    onCheckedChange={(checked) =>
                      setValue("district_required", checked as boolean)
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Thana Field Settings */}
          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-green-600" />
                Thana Field
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show_thana" className="text-base">
                    Show Thana Field
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Display thana selection in the order form
                  </p>
                </div>
                <Checkbox
                  id="show_thana"
                  checked={showThana}
                  onCheckedChange={(checked) =>
                    setValue("show_thana", checked as boolean)
                  }
                />
              </div>

              {showThana && (
                <div className="flex bg-amber-100 border-amber-500 items-center justify-between pl-6 border-l-2 px-2 py-2 ">
                  <div className="space-y-0.5">
                    <Label htmlFor="thana_required" className="text-base">
                      Make Thana Required
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Customer must select a thana to place order
                    </p>
                  </div>
                  <Checkbox
                    id="thana_required"
                    checked={watch("thana_required")}
                    onCheckedChange={(checked) =>
                      setValue("thana_required", checked as boolean)
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Email Field Settings */}
          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Mail className="h-5 w-5 text-purple-600" />
                Email Field
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show_email" className="text-base">
                    Show Email Field
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Display email input in the order form
                  </p>
                </div>
                <Checkbox
                  id="show_email"
                  checked={showEmail}
                  onCheckedChange={(checked) =>
                    setValue("show_email", checked as boolean)
                  }
                />
              </div>

              {showEmail && (
                <div className="flex bg-amber-100 border-amber-500 items-center justify-between pl-6 border-l-2 px-2 py-2 ">
                  <div className="space-y-0.5">
                    <Label htmlFor="email_required" className="text-base">
                      Make Email Required
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Customer must provide email to place order
                    </p>
                  </div>
                  <Checkbox
                    id="email_required"
                    checked={watch("email_required")}
                    onCheckedChange={(checked) =>
                      setValue("email_required", checked as boolean)
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        {/* Save Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            disabled={isSaving}
            className="min-w-32"
            size="lg"
          >
            {isSaving ? (
              <>
                <Loader2 className=" h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
