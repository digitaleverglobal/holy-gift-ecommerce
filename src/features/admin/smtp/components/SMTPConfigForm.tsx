"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, TestTube, Save, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

// Form validation schema
const smtpFormSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z
    .number()
    .int()
    .positive()
    .min(1)
    .max(65535, "Port must be between 1 and 65535"),
  secure: z.boolean(),
  auth: z.object({
    user: z.string().email("Auth user must be a valid email"),
    pass: z.string().min(1, "SMTP password is required"),
  }),
  from_name: z.string().min(1, "From name is required"),
  from_email: z.string().email("From email must be valid"),
  reply_to: z
    .string()
    .email("Reply-to must be valid")
    .optional()
    .or(z.literal("")),
  is_active: z.boolean(),
});

type SMTPFormData = z.infer<typeof smtpFormSchema>;

export default function SMTPConfigForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const form = useForm<SMTPFormData>({
    resolver: zodResolver(smtpFormSchema),
    defaultValues: {
      host: "",
      port: 587,
      secure: false,
      auth: {
        user: "",
        pass: "",
      },
      from_name: "",
      from_email: "",
      reply_to: "",
      is_active: true,
    },
  });

  // Load existing SMTP configuration
  useEffect(() => {
    loadSMTPConfig();
  }, []);

  const loadSMTPConfig = async () => {
    setIsLoadingConfig(true);
    try {
      const response = await fetch("/api/admin/smtp");
      if (response.ok) {
        const result = await response.json();
        // Check for active config first, then fallback to roles array for backward compatibility
        console.log("Result: ", result.data.data);
        const config =
          result.data.data?.activeConfig ||
          (result.data.data?.roles?.length > 0
            ? result.data.data.roles[0]
            : null);
        console.log("Config: ", config);
        if (config) {
          form.reset({
            host: config.host || "",
            port: config.port || 587,
            secure: config.secure || false,
            auth: {
              user: config.auth?.user || "",
              pass: config.auth?.pass || "",
            },
            from_name: config.from_name || "",
            from_email: config.from_email || "",
            reply_to: config.reply_to || "",
            is_active: config.is_active !== false,
          });
          // toast.success("Loaded existing SMTP configuration");
        } else {
          toast.info(
            "No existing SMTP configuration found. Please configure your SMTP settings."
          );
        }
      }
    } catch (error) {
      console.error("Error loading SMTP config:", error);
      toast.error("Failed to load existing SMTP configuration");
    } finally {
      setIsLoadingConfig(false);
    }
  };

  const onSubmit = async (data: SMTPFormData) => {
    setIsLoading(true);
    try {
      // Transform data to match API expectations
      const payload = {
        host: data.host,
        port: data.port,
        secure: data.secure,
        auth: {
          user: data.auth.user,
          pass: data.auth.pass,
        },
        fromName: data.from_name,
        fromEmail: data.from_email,
        replyTo: data.reply_to || undefined,
        isActive: data.is_active,
      };

      const response = await fetch("/api/admin/smtp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast.success("SMTP configuration saved successfully!");
        setTestResult(null);
        // Reload the configuration to show the updated values
        await loadSMTPConfig();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || "Failed to save SMTP configuration");
      }
    } catch (error) {
      console.error("Error saving SMTP config:", error);
      toast.error("An error occurred while saving the configuration");
    } finally {
      setIsLoading(false);
    }
  };

  const testConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    try {
      const formData = form.getValues();
      const payload = {
        host: formData.host,
        port: formData.port,
        secure: formData.secure,
        auth: {
          user: formData.auth.user,
          pass: formData.auth.pass,
        },
        fromEmail: formData.from_email,
        fromName: formData.from_name,
      };

      // This would be a test endpoint - you'll need to create this
      const response = await fetch("/api/admin/smtp/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok) {
        setTestResult({
          success: true,
          message: result.message || "SMTP connection test successful!",
        });
        toast.success("SMTP connection test successful!");
      } else {
        setTestResult({
          success: false,
          message: result.message || "SMTP connection test failed",
        });
        toast.error("SMTP connection test failed");
      }
    } catch (error) {
      console.error("Error testing SMTP connection:", error);
      setTestResult({
        success: false,
        message: "Failed to test SMTP connection",
      });
      toast.error("Failed to test SMTP connection");
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">SMTP Configuration</h2>
        <p className="text-muted-foreground">
          Configure your SMTP server settings for sending emails.
        </p>
      </div>

      {isLoadingConfig && (
        <Alert className="border-blue-200 bg-blue-50">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <AlertDescription className="text-blue-800">
              Loading existing SMTP configuration...
            </AlertDescription>
          </div>
        </Alert>
      )}

      {testResult && (
        <Alert
          className={
            testResult.success
              ? "border-green-200 bg-green-50"
              : "border-red-200 bg-red-50"
          }
        >
          <div className="flex items-center gap-2">
            {testResult.success ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <XCircle className="h-4 w-4 text-red-600" />
            )}
            <AlertDescription
              className={testResult.success ? "text-green-800" : "text-red-800"}
            >
              {testResult.message}
            </AlertDescription>
          </div>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Server Settings</CardTitle>
              <CardDescription>
                Configure your SMTP server connection details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="host"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SMTP Host</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="smtp.gmail.com"
                          disabled={isLoadingConfig}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Port</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="587"
                          disabled={isLoadingConfig}
                          value={field.value}
                          onChange={(e) => {
                            const value = e.target.value;
                            // Convert to number, default to 587 if empty
                            const numValue =
                              value === "" ? 587 : parseInt(value) || 587;
                            field.onChange(numValue);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Common ports: 587 (TLS), 465 (SSL), 25 (non-secure)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="secure"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel>SSL/TLS</FormLabel>
                        <FormDescription>
                          Enable for port 465 (SSL)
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>
                Enter your SMTP server credentials.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="auth.user"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username/Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="your-email@gmail.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="auth.pass"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="App password or password"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Use app password for Gmail and other providers that
                        support 2FA
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Email Settings</CardTitle>
              <CardDescription>
                Configure the sender information for outgoing emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="from_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your Company Name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="from_email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="noreply@yourcompany.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="reply_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reply To (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="support@yourcompany.com"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Email address where replies should be sent
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Active Configuration</FormLabel>
                      <FormDescription>
                        Enable this SMTP configuration for sending emails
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

          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={testConnection}
              disabled={isTesting || isLoading || isLoadingConfig}
              className="gap-2"
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4" />
              )}
              Test Connection
            </Button>

            <Button
              type="submit"
              disabled={isLoading || isTesting || isLoadingConfig}
              className="gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Configuration
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
