"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Loader2,
  Save,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Plug,
} from "lucide-react";
import { toast } from "sonner";
import { CourierType } from "../types/courier-credential.types";

interface CourierConfigFormProps {
  courier: CourierType;
}

interface StoredCredentials {
  username?: string;
  email?: string;
  phone?: string;
  // Steadfast: which secrets are saved (the values are never sent back)
  hasApiKey?: boolean;
  hasSecretKey?: boolean;
  hasAuthToken?: boolean;
  hasPassword?: boolean;
  // Pathao
  clientId?: string;
  hasClientSecret?: boolean;
}

// Masked inputs; left blank on edit to keep the saved value
const SECRET_FIELDS = ["password", "apiKey", "secretKey", "authToken", "clientSecret"];

const savedFlag: Record<string, keyof StoredCredentials> = {
  password: "hasPassword",
  apiKey: "hasApiKey",
  secretKey: "hasSecretKey",
  authToken: "hasAuthToken",
  clientSecret: "hasClientSecret",
};

// Couriers whose GET reports a has* flag per secret
const REPORTS_SAVED_FLAGS: CourierType[] = ["steadfast", "pathao"];

/**
 * Stands in for a saved secret, so its field shows as filled (dots) instead
 * of looking empty. The real value never leaves the server; on save this is
 * sent as blank, which the API treats as "keep the saved value".
 */
const SAVED_SECRET = "__saved_secret_unchanged__";

function isSecretSaved(
  courier: CourierType,
  stored: StoredCredentials | null,
  field: string,
): boolean {
  if (!stored || !SECRET_FIELDS.includes(field)) return false;
  // RedX and Paperfly always store a password with their record
  return REPORTS_SAVED_FLAGS.includes(courier)
    ? !!stored[savedFlag[field]]
    : field === "password";
}

const formSchemas: Record<CourierType, z.ZodObject<any>> = {
  pathao: z.object({
    username: z.string().min(1, "Username is required"),
    password: z.string().optional(),
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
  }),
  steadfast: z.object({
    apiKey: z.string().optional(),
    secretKey: z.string().optional(),
    authToken: z.string().optional(),
    email: z.union([z.literal(""), z.string().email("Valid email is required")]),
    password: z.string().optional(),
  }),
  redx: z.object({
    phone: z
      .string()
      .min(11, "Phone must start with 8801 and be at least 11 digits"),
    password: z.string().optional(),
  }),
  paperfly: z.object({
    username: z.string().min(1, "Username is required"),
    password: z.string().optional(),
  }),
};

const fieldLabels: Record<CourierType, Record<string, string>> = {
  pathao: {
    username: "Merchant Login Email",
    password: "Password",
    clientId: "Client ID (optional)",
    clientSecret: "Client Secret (optional)",
  },
  steadfast: {
    apiKey: "API Key",
    secretKey: "Secret Key",
    authToken: "Auth Token (optional)",
    email: "Login Email (optional)",
    password: "Login Password (optional)",
  },
  redx: {
    phone: "Phone Number (with 880)",
    password: "Password",
  },
  paperfly: {
    username: "Merchant Username",
    password: "Password",
  },
};

const fieldDescriptions: Record<CourierType, Record<string, string>> = {
  pathao: {
    username: "The email you log in to the Pathao merchant panel with",
    password: "Your Pathao merchant panel password",
    clientId: "Pathao merchant panel → Developers API → Merchant API Credentials",
    clientSecret: "Shown next to the client ID. Both are needed for the API login",
  },
  steadfast: {
    apiKey: "From your Steadfast merchant panel (API settings)",
    secretKey: "From your Steadfast merchant panel (API settings)",
    authToken: "Saved for reference; the fraud check only needs the API key and secret key",
    email: "Only used if the API keys are not set",
    password: "Only used if the API keys are not set",
  },
  redx: {
    phone: "Enter your phone number in format: 8801XXXXXXXXX",
    password: "Enter your RedX account password",
  },
  paperfly: {
    username:
      "Enter your Paperfly merchant username (letters and numbers allowed)",
    password: "Enter your Paperfly merchant account password",
  },
};

const courierNames: Record<CourierType, string> = {
  pathao: "Pathao",
  steadfast: "Steadfast",
  redx: "RedX",
  paperfly: "Paperfly",
};

export default function CourierConfigForm({ courier }: CourierConfigFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean;
    hasCredentials: boolean;
  } | null>(null);
  const [storedCredentials, setStoredCredentials] =
    useState<StoredCredentials | null>(null);
  const [lastAuthenticatedAt, setLastAuthenticatedAt] = useState<Date | null>(
    null,
  );

  const schema = formSchemas[courier];
  const labels = fieldLabels[courier];
  const descriptions = fieldDescriptions[courier];
  const courierName = courierNames[courier];

  const defaultValues: Record<string, string> = {};
  Object.keys(labels).forEach((key) => {
    defaultValues[key] = "";
  });

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    checkConnectionStatus();
  }, [courier]);

  const checkConnectionStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const response = await fetch(`/api/settings/couriers/${courier}`);
      if (response.ok) {
        const result = await response.json();
        setConnectionStatus(result.data);
        setStoredCredentials(result.data.credentials || null);
        setLastAuthenticatedAt(
          result.data.lastAuthenticatedAt
            ? new Date(result.data.lastAuthenticatedAt)
            : null,
        );

        if (result.data.credentials) {
          const creds = result.data.credentials;
          // Start from blanks so fields with nothing saved stay "" not undefined
          const formValues: Record<string, string> = { ...defaultValues };

          if (creds.username) formValues.username = creds.username;
          if (creds.email) formValues.email = creds.email;
          if (creds.phone) formValues.phone = creds.phone;
          if (creds.clientId) formValues.clientId = creds.clientId;
          // Saved secrets show as dots; unsaved ones stay empty
          SECRET_FIELDS.filter((key) => key in labels).forEach((key) => {
            formValues[key] = isSecretSaved(courier, creds, key)
              ? SAVED_SECRET
              : "";
          });

          form.reset(formValues);
        }
      }
    } catch (error) {
      console.error("Error checking connection status:", error);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const onSubmit = async (submitted: z.infer<typeof schema>) => {
    // An untouched saved secret goes out blank: the API keeps the saved value
    const data: Record<string, string> = Object.fromEntries(
      Object.entries(submitted as Record<string, string>).map(([key, value]) => [
        key,
        value === SAVED_SECRET ? "" : value,
      ]),
    );

    if (courier === "steadfast") {
      const hasKeys =
        (data.apiKey || storedCredentials?.hasApiKey) &&
        (data.secretKey || storedCredentials?.hasSecretKey);
      const hasLogin =
        data.email && (data.password || storedCredentials?.hasPassword);
      if (!hasKeys && !hasLogin) {
        form.setError("apiKey", {
          type: "manual",
          message: "Enter the API key and secret key",
        });
        return;
      }
    } else if (
      courier === "pathao" &&
      !!data.clientId !== !!(data.clientSecret || storedCredentials?.hasClientSecret)
    ) {
      form.setError(data.clientId ? "clientSecret" : "clientId", {
        type: "manual",
        message: "Enter both the client ID and client secret",
      });
      return;
    } else if (!connectionStatus?.hasCredentials && !data.password) {
      form.setError("password", {
        type: "manual",
        message: "Password is required for new credentials",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/settings/couriers/${courier}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast.success(`${courierName} credentials saved successfully!`);
        await checkConnectionStatus();
      } else {
        const errorData = await response.json();
        toast.error(
          errorData.error?.message ||
            `Failed to save ${courierName} credentials`,
        );
      }
    } catch (error) {
      console.error("Error saving credentials:", error);
      toast.error(`An error occurred while saving ${courierName} credentials`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(`Are you sure you want to delete ${courierName} credentials?`)
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/settings/couriers/${courier}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast.success(`${courierName} credentials deleted successfully!`);
        await checkConnectionStatus();
        form.reset();
      } else {
        const errorData = await response.json();
        toast.error(
          errorData.error?.message ||
            `Failed to delete ${courierName} credentials`,
        );
      }
    } catch (error) {
      console.error("Error deleting credentials:", error);
      toast.error(
        `An error occurred while deleting ${courierName} credentials`,
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const testConnection = async () => {
    setIsTesting(true);
    try {
      const response = await fetch(`/api/settings/couriers/${courier}/test`, {
        method: "POST",
      });

      const result = await response.json();

      if (response.ok && result.data?.success) {
        toast.success(result.data.message || "Connection test successful!");
        await checkConnectionStatus();
      } else {
        const errorMsg =
          result.data?.message ||
          result.error?.message ||
          "Connection test failed";
        toast.error(errorMsg);
      }
    } catch (error) {
      console.error("Error testing connection:", error);
      toast.error(`Failed to test ${courierName} connection`);
    } finally {
      setIsTesting(false);
    }
  };

  const fields = Object.keys(labels) as Array<keyof typeof labels>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">
            {courierName} Configuration
          </h2>
          <p className="text-muted-foreground">
            Configure your {courierName} credentials for fraud checking.
          </p>
          {lastAuthenticatedAt && (
            <p className="text-sm text-muted-foreground mt-1">
              Last authenticated: {lastAuthenticatedAt.toLocaleString()}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          {connectionStatus?.hasCredentials && (
            <Button
              variant="outline"
              size="sm"
              onClick={testConnection}
              disabled={isTesting || isLoadingStatus}
              className="gap-2"
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plug className="h-4 w-4" />
              )}
              Test Connection
            </Button>
          )}
          {isLoadingStatus ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Checking status...</span>
            </div>
          ) : connectionStatus?.hasCredentials ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting || isTesting}
              className="gap-2"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete Credentials
            </Button>
          ) : null}
        </div>
      </div>

      {connectionStatus && (
        <Alert
          className={
            connectionStatus.connected
              ? "border-green-200 bg-green-50"
              : connectionStatus.hasCredentials
                ? "border-yellow-200 bg-yellow-50"
                : "border-gray-200 bg-gray-50"
          }
        >
          {connectionStatus.connected ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : connectionStatus.hasCredentials ? (
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          ) : (
            <XCircle className="h-4 w-4 text-gray-400" />
          )}
          <AlertDescription
            className={
              connectionStatus.connected
                ? "text-green-800"
                : connectionStatus.hasCredentials
                  ? "text-yellow-800"
                  : "text-gray-600"
            }
          >
            {connectionStatus.connected
              ? `${courierName} is connected and ready for fraud checking.`
              : connectionStatus.hasCredentials
                ? `${courierName} credentials are saved but authentication may be required.`
                : `No ${courierName} credentials configured.`}
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Credentials</CardTitle>
              <CardDescription>
                Enter your {courierName} account credentials.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fields.map((field) => {
                  const isSecret = SECRET_FIELDS.includes(field as string);
                  const isSaved = isSecretSaved(
                    courier,
                    storedCredentials,
                    field as string,
                  );
                  return (
                  <FormField
                    key={field as string}
                    control={form.control}
                    name={field as string}
                    render={({ field: fieldProps }) => (
                      <FormItem>
                        <FormLabel>{labels[field as string]}</FormLabel>
                        <FormControl>
                          <Input
                            type={isSecret ? "password" : "text"}
                            autoComplete={isSecret ? "new-password" : undefined}
                            placeholder={
                              isSaved
                                ? "Saved. Enter a new value to replace it"
                                : `Enter ${labels[field as string].toLowerCase()}`
                            }
                            disabled={isLoading || isLoadingStatus}
                            value={fieldProps.value as string}
                            onChange={fieldProps.onChange}
                            // Clicking a saved secret clears it for a new value;
                            // leaving it empty puts the saved one back
                            onFocus={() => {
                              if (fieldProps.value === SAVED_SECRET) {
                                fieldProps.onChange("");
                              }
                            }}
                            onBlur={() => {
                              if (isSaved && !fieldProps.value) {
                                fieldProps.onChange(SAVED_SECRET);
                              }
                              fieldProps.onBlur();
                            }}
                            name={fieldProps.name}
                            ref={fieldProps.ref}
                          />
                        </FormControl>
                        <FormDescription>
                          {isSaved
                            ? "Saved and hidden. Click to type a new value; leave it to keep the saved one"
                            : descriptions[field as string]}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={isLoading || isLoadingStatus || isTesting}
              className="gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {connectionStatus?.hasCredentials
                ? "Update Credentials"
                : "Save Credentials"}
            </Button>
          </div>
        </form>
      </Form>

      {courier === "steadfast" && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Note:</strong> The fraud check uses Steadfast&apos;s customer
            score API with your API key and secret key. Steadfast shows exact
            delivered/cancelled counts only while you book parcels regularly;
            otherwise the check reports the delivery percentage instead. Checks
            are rate limited by your daily parcel volume.
          </AlertDescription>
        </Alert>
      )}

      {courier === "pathao" && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Note:</strong> With a client ID and secret saved, the
            rating logs in through Pathao&apos;s official API, which also needs
            your merchant email and password. If Pathao rejects that login for
            ratings, the merchant panel login is used instead. Test Connection
            makes one real rating request and tells you which login worked.
          </AlertDescription>
        </Alert>
      )}

      {courier === "redx" && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Note:</strong> RedX may impose rate limits. If you encounter
            rate limit errors, please wait before retrying fraud checks.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
