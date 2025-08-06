"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, Loader2 } from "lucide-react";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDeliveryPartnersStore } from "@/store/delivery-partners-store";
import { DeliveryPartner } from "../types/deliveryPartners.types";
import { toast } from "sonner";

// Base schema
const baseSchema = z.object({
  description: z.string().min(1),
  icon: z.string().url().optional().or(z.literal("")),
  is_active: z.boolean(),
});

const steadfastSchema = baseSchema.extend({
  api_key: z.string().min(1),
  secret_key: z.string().min(1),
});

const redxSchema = baseSchema.extend({
  sandbox: z.boolean(),
  access_token: z.string().min(1),
});

const pathaoSchema = baseSchema.extend({
  test_store_id: z.string().optional(),
  store_id: z.string().min(1),
  client_id: z.string().min(1),
  client_secret: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(1),
});

interface EditDeliveryPartnerDialogProps {
  partner: DeliveryPartner | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditDeliveryPartnerDialog({
  partner,
  open,
  onOpenChange,
}: EditDeliveryPartnerDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updateDeliveryPartner } = useDeliveryPartnersStore();

  const schema = (() => {
    switch (partner?.name) {
      case "Steadfast Delivery":
        return steadfastSchema;
      case "Redx":
        return redxSchema;
      case "Pathao":
        return pathaoSchema;
      default:
        return baseSchema;
    }
  })();

  type FormSchema =
    | z.infer<typeof baseSchema>
    | z.infer<typeof steadfastSchema>
    | z.infer<typeof redxSchema>
    | z.infer<typeof pathaoSchema>;

  const form = useForm<FormSchema>({
    resolver: zodResolver(schema),
    defaultValues: {} as FormSchema, // will be set via `reset`
  });

  useEffect(() => {
    if (partner && open) {
      const baseDefaults = {
        description: partner.description,
        icon: partner.icon ?? "",
        is_active: partner.is_active,
      };

      let additional: Partial<FormSchema>;

      switch (partner.name) {
        case "Steadfast Delivery":
          additional = {
            api_key: partner.api_key ?? "",
            secret_key: partner.secret_key ?? "",
          } as Partial<FormSchema>;
          break;
        case "Redx":
          additional = {
            sandbox: partner.sandbox ?? false,
            access_token: partner.access_token ?? "",
          } as Partial<FormSchema>;
          break;
        case "Pathao":
          additional = {
            test_store_id: partner.test_store_id ?? "",
            store_id: partner.store_id ?? "",
            client_id: partner.client_id ?? "",
            client_secret: partner.client_secret ?? "",
            username: partner.username ?? "",
            password: partner.password ?? "",
          } as Partial<FormSchema>;
          break;
        default:
          additional = {};
      }

      form.reset({
        ...baseDefaults,
        ...additional,
      } as FormSchema);
    }
  }, [partner, open, form]);

  const onSubmit = async (values: FormSchema) => {
    if (!partner) return;
    setIsSubmitting(true);
    try {
      await updateDeliveryPartner(partner._id, {
        name: partner.name,
        ...values,
        icon: values.icon || undefined,
      });

      toast.success(`Updated ${partner.name} successfully`);
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Update failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!partner) return null;

  const renderPartnerSpecificFields = () => {
    switch (partner.name) {
      case "Steadfast Delivery":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Steadfast Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                    <FormLabel>Secret Key</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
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
              <CardTitle>Redx Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="access_token"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Access Token</FormLabel>
                    <FormControl>
                      <Textarea className="min-h-[100px]" {...field} />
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
                    <div>
                      <FormLabel>Sandbox Mode</FormLabel>
                      <FormDescription>Enable test mode</FormDescription>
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
              <CardTitle>Pathao Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ["store_id", "Store ID"],
                ["test_store_id", "Test Store ID"],
                ["client_id", "Client ID"],
                ["client_secret", "Client Secret"],
                ["username", "Username"],
                ["password", "Password"],
              ].map(([key, label]) => (
                <FormField
                  key={key}
                  control={form.control}
                  name={key as keyof FormSchema}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <Input
                          type={key.includes("password") ? "password" : "text"}
                          {...field}
                          value={
                            typeof field.value === "boolean"
                              ? String(field.value)
                              : field.value ?? ""
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle>Edit {partner.name}</DialogTitle>
          <DialogDescription>
            Update the configuration for this delivery partner
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" />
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
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        Optional: Link to the logo/icon
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div>
                        <FormLabel>Active</FormLabel>
                        <FormDescription>
                          Enable this partner for delivery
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

            {/* Conditional Fields */}
            {renderPartnerSpecificFields()}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Update Partner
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
