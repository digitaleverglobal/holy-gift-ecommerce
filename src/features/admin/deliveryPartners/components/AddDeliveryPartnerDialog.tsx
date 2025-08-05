"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDeliveryPartnersStore } from "@/store/delivery-partners-store";
import { CreateDeliveryPartnerData } from "../types/deliveryPartners.types";
import { toast } from "sonner";

const baseSchema = z.object({
  name: z.enum(["Steadfast Delivery", "Redx", "Pathao"]),
  description: z.string().min(1, "Description is required"),
  icon: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  is_active: z.boolean().default(false),
});

const steadfastSchema = baseSchema.extend({
  name: z.literal("Steadfast Delivery"),
  api_key: z.string().min(1, "API key is required for Steadfast Delivery"),
  secret_key: z
    .string()
    .min(1, "Secret key is required for Steadfast Delivery"),
  is_active: z.boolean(),
});
const redxSchema = baseSchema.extend({
  name: z.literal("Redx"),
  sandbox: z.boolean(),
  access_token: z.string().min(1, "Access token is required for Redx"),
  is_active: z.boolean(),
});
const pathaoSchema = baseSchema.extend({
  name: z.literal("Pathao"),
  test_store_id: z.string().optional(),
  store_id: z.string().min(1, "Store ID is required for Pathao"),
  client_id: z.string().min(1, "Client ID is required for Pathao"),
  client_secret: z.string().min(1, "Client secret is required for Pathao"),
  username: z.string().min(1, "Username is required for Pathao"),
  password: z.string().min(1, "Password is required for Pathao"),
  is_active: z.boolean(),
});

const formSchema = z.discriminatedUnion("name", [
  steadfastSchema,
  redxSchema,
  pathaoSchema,
]);

interface AddDeliveryPartnerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddDeliveryPartnerDialog({
  open,
  onOpenChange,
}: AddDeliveryPartnerDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { createDeliveryPartner } = useDeliveryPartnersStore();

  const getDefaultValues = (): Partial<z.infer<typeof formSchema>> => ({
    name: "Steadfast Delivery",
    description: "",
    icon: "",
    is_active: false,
    api_key: "",
    secret_key: "",
    // Only include Redx fields if Redx is selected
    ...(selectedPartner === "Redx" && {
      sandbox: false,
      access_token: "",
    }),
    // Only include Pathao fields if Pathao is selected
    ...(selectedPartner === "Pathao" && {
      test_store_id: "",
      store_id: "",
      client_id: "",
      client_secret: "",
      username: "",
      password: "",
    }),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const selectedPartner = form.watch("name");

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      const data: CreateDeliveryPartnerData = {
        ...values,
        icon: values.icon || undefined,
      };

      await createDeliveryPartner(data);
      toast.success("Delivery partner created successfully");
      form.reset();
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to create delivery partner");
      console.error("Error creating delivery partner:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPartnerSpecificFields = () => {
    switch (selectedPartner) {
      case "Steadfast Delivery":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Steadfast Configuration</CardTitle>
              <CardDescription>
                Enter your Steadfast Delivery API credentials
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Steadfast API key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="secret_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Secret Key *</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Enter Steadfast secret key"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        );

      case "Redx":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Redx Configuration</CardTitle>
              <CardDescription>Enter your Redx API credentials</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="access_token"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Access Token *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter Redx access token"
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sandbox"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Sandbox Mode</FormLabel>
                      <FormDescription>
                        Enable sandbox mode for testing
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        );

      case "Pathao":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pathao Configuration</CardTitle>
              <CardDescription>
                Enter your Pathao API credentials
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="store_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Store ID *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter store ID" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="test_store_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Test Store ID</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter test store ID" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="client_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client ID *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter client ID" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="client_secret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Secret *</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Enter client secret"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter username" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password *</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Enter password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
          <DialogTitle>Add Delivery Partner</DialogTitle>
          <DialogDescription>
            Configure a new delivery service integration
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Basic Information</CardTitle>
                <CardDescription>
                  General details about the delivery partner
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delivery Partner *</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select delivery partner" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Steadfast Delivery">
                            Steadfast Delivery
                          </SelectItem>
                          <SelectItem value="Redx">Redx</SelectItem>
                          <SelectItem value="Pathao">Pathao</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description *</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter description for this delivery partner"
                          className="min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/icon.png"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Optional: URL to the delivery partner's logo
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Active Status
                        </FormLabel>
                        <FormDescription>
                          Enable this delivery partner for use
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Partner-specific configuration */}
            {renderPartnerSpecificFields()}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Partner
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
