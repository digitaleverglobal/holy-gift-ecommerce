"use client";

import { useState, useEffect } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Save,
  AlertCircle,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  Truck,
  Users,
  KeyRound,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import type {
  DeliveryPartner,
  DeliveryPartnerAccount,
  CreateDeliveryPartnerAccountData,
} from "../types/deliveryPartners.types";
import { z } from "zod";

// Validation schema for account
const createSteadfastAccountSchema = z.object({
  account_name: z.string().min(1, "Account name is required"),
  account_label: z.string().optional(),
  is_active: z.boolean().optional(),
  api_key: z.string().min(1, "API Key is required"),
  secret_key: z.string().min(1, "Secret Key is required"),
  auth_token: z.string().optional(),
});

const createRedxAccountSchema = z.object({
  account_name: z.string().min(1, "Account name is required"),
  account_label: z.string().optional(),
  is_active: z.boolean().optional(),
  access_token: z.string().min(1, "Access Token is required"),
  sandbox: z.boolean().optional(),
});

const createPathaoAccountSchema = z.object({
  account_name: z.string().min(1, "Account name is required"),
  account_label: z.string().optional(),
  is_active: z.boolean().optional(),
  store_id: z.string().min(1, "Store ID is required"),
  client_id: z.string().min(1, "Client ID is required"),
  client_secret: z.string().min(1, "Client Secret is required"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  test_store_id: z.string().optional(),
  sandbox: z.boolean().optional(),
  webhook_integration_secret: z.string().optional(),
});

type FormData =
  | z.infer<typeof createSteadfastAccountSchema>
  | z.infer<typeof createRedxAccountSchema>
  | z.infer<typeof createPathaoAccountSchema>;

interface DeliveryPartnerAccountsDialogProps {
  partner: DeliveryPartner;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (partner: DeliveryPartner) => void;
}

interface AccountFormData {
  account_name: string;
  account_label: string;
  is_active: boolean;
  api_key?: string;
  secret_key?: string;
  auth_token?: string;
  access_token?: string;
  sandbox?: boolean;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;
  test_store_id?: string;
  webhook_integration_secret?: string;
}

// Read-only Pathao webhook secret with copy and regenerate actions.
function WebhookSecretField({
  secret,
  regenerating,
  onRegenerate,
}: {
  secret?: string;
  regenerating: boolean;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      toast.success("Webhook secret copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please copy the secret manually.");
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
        Webhook secret
        <span className="font-normal text-muted-foreground">
          · paste into Pathao → Webhook Integration → Secret
        </span>
      </div>
      {secret ? (
        <div className="flex items-center gap-1.5">
          <Input
            value={secret}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            className="h-9 text-xs font-mono bg-background"
            aria-label="Pathao webhook secret"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copy}
            className="h-9 w-9 p-0 shrink-0"
            aria-label="Copy webhook secret"
          >
            {copied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRegenerate}
            disabled={regenerating}
            className="h-9 w-9 p-0 shrink-0"
            aria-label="Generate a new webhook secret"
            title="Generate a new secret"
          >
            {regenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRegenerate}
          disabled={regenerating}
          className="h-9 text-xs"
        >
          {regenerating ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
          Generate webhook secret
        </Button>
      )}
    </div>
  );
}

// Password input with eye button component
function PasswordInputWithToggle({
  id,
  show,
  onToggle,
  register,
  placeholder,
  required,
  className,
  error,
}: {
  id: string;
  show: boolean;
  onToggle: () => void;
  register: any;
  placeholder?: string;
  required?: boolean;
  className?: string;
  error?: string;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        {...register(id)}
        placeholder={placeholder}
        type={show ? "text" : "password"}
        required={required}
        className={className}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        tabIndex={-1}
      >
        {show ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
      </button>
      {error && (
        <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}

export function DeliveryPartnerAccountsDialog({
  partner,
  open,
  onOpenChange,
  onUpdate,
}: DeliveryPartnerAccountsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<DeliveryPartnerAccount[]>([]);
  const [editingAccount, setEditingAccount] =
    useState<DeliveryPartnerAccount | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(
    null,
  );
  // Password visibility states
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [showAuthToken, setShowAuthToken] = useState(false);
  const [showAccessToken, setShowAccessToken] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showIntegrationSecret, setShowIntegrationSecret] = useState(false);
  const [regeneratingSecretFor, setRegeneratingSecretFor] = useState<
    string | null
  >(null);
  const router = useRouter();

  const getValidationSchema = () => {
    switch (partner.name) {
      case "Steadfast Delivery":
        return createSteadfastAccountSchema;
      case "Redx":
        return createRedxAccountSchema;
      case "Pathao":
        return createPathaoAccountSchema;
      default:
        return createSteadfastAccountSchema;
    }
  };

  const getDefaultValues = (): AccountFormData => ({
    account_name: "",
    account_label: "",
    is_active: true,
    api_key: "",
    secret_key: "",
    auth_token: "",
    access_token: "",
    sandbox: false,
    store_id: "",
    client_id: "",
    client_secret: "",
    username: "",
    password: "",
    test_store_id: "",
    webhook_integration_secret: "",
  });

  const form = useForm<AccountFormData>({
    resolver: zodResolver(getValidationSchema()) as any,
    defaultValues: getDefaultValues(),
  });

  // Fetch accounts when dialog opens
  useEffect(() => {
    if (open) {
      fetchAccounts();
    }
  }, [open, partner._id]);

  const fetchAccounts = async () => {
    try {
      const response = await fetch(
        `/api/admin/delivery-partners/${partner._id}/accounts`,
      );
      const data = await response.json();
      if (data.success) {
        // Transform _id to id for frontend compatibility
        const transformedAccounts = (data.data.accounts || []).map(
          (account: any) => ({
            ...account,
            id: account._id || account.id,
          }),
        );
        setAccounts(transformedAccounts);
      }
    } catch (error) {
      console.error("Error fetching accounts:", error);
      toast.error("Failed to fetch accounts");
    }
  };

  const resetForm = () => {
    form.reset(getDefaultValues());
    setEditingAccount(null);
    setShowAddForm(false);
  };

  const handleEditAccount = (account: DeliveryPartnerAccount) => {
    setEditingAccount(account);
    setShowAddForm(true);
    form.reset({
      account_name: account.account_name,
      account_label: account.account_label || "",
      is_active: account.is_active,
      api_key: account.api_key || "",
      secret_key: account.secret_key || "",
      auth_token: account.auth_token || "",
      access_token: account.access_token || "",
      sandbox: account.sandbox || false,
      store_id: account.store_id || "",
      client_id: account.client_id || "",
      client_secret: account.client_secret || "",
      username: account.username || "",
      password: account.password || "",
      test_store_id: account.test_store_id || "",
      webhook_integration_secret: account.webhook_integration_secret || "",
    });
  };

  const regenerateWebhookSecret = async (account: DeliveryPartnerAccount) => {
    if (
      account.webhook_secret &&
      !window.confirm(
        "Generate a new webhook secret? Pathao will be rejected until you paste the new secret into the Pathao panel.",
      )
    ) {
      return;
    }
    try {
      setRegeneratingSecretFor(account.id);
      const response = await fetch(
        `/api/admin/delivery-partners/${partner._id}/accounts/${account.id}/webhook-secret`,
        { method: "POST" },
      );
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || "Failed to generate webhook secret");
      }
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === account.id
            ? { ...a, webhook_secret: result.data.webhook_secret }
            : a,
        ),
      );
      toast.success("New webhook secret generated. Update it in the Pathao panel.");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate webhook secret");
    } finally {
      setRegeneratingSecretFor(null);
    }
  };

  const handleDeleteAccount = (accountId: string) => {
    setDeletingAccountId(accountId);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteAccount = async () => {
    if (!deletingAccountId) return;

    try {
      setLoading(true);
      const response = await fetch(
        `/api/admin/delivery-partners/${partner._id}/accounts/${deletingAccountId}`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || "Failed to delete account");
      }

      toast.success("Account deleted successfully");
      setDeleteDialogOpen(false);
      setDeletingAccountId(null);
      fetchAccounts();
      onUpdate({
        ...partner,
        accounts: accounts.filter((a) => a.id !== deletingAccountId),
      });
    } catch (error: any) {
      console.error("Error deleting account:", error);
      toast.error(error.message || "Failed to delete account");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: AccountFormData) => {
    try {
      setLoading(true);

      const url = editingAccount
        ? `/api/admin/delivery-partners/${partner._id}/accounts/${editingAccount.id}`
        : `/api/admin/delivery-partners/${partner._id}/accounts`;

      const response = await fetch(url, {
        method: editingAccount ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || "Failed to save account");
      }

      toast.success(
        editingAccount
          ? "Account updated successfully"
          : "Account added successfully",
      );
      resetForm();
      fetchAccounts();

      // Update parent - transform _id to id for frontend compatibility
      if (result.data.account) {
        const transformedAccount = {
          ...result.data.account,
          id: result.data.account._id || result.data.account.id,
        };
        const updatedAccounts = editingAccount
          ? accounts.map((a) =>
              a.id === editingAccount.id ? transformedAccount : a,
            )
          : [...accounts, transformedAccount];
        onUpdate({ ...partner, accounts: updatedAccounts });
      }
    } catch (error: any) {
      console.error("Error saving account:", error);
      toast.error(error.message || "Failed to save account");
    } finally {
      setLoading(false);
    }
  };

  const renderAccountFields = () => {
    switch (partner.name) {
      case "Steadfast Delivery":
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name" className="text-sm font-medium">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label" className="text-sm font-medium">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="api_key" className="text-sm font-medium">
                  API Key *
                </Label>
                <PasswordInputWithToggle
                  id="api_key"
                  show={showApiKey}
                  onToggle={() => setShowApiKey(!showApiKey)}
                  register={form.register}
                  placeholder="Enter API key"
                  required
                  className="h-10 text-sm pr-10"
                  error={form.formState.errors.api_key?.message as string}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="secret_key" className="text-sm font-medium">
                  Secret Key *
                </Label>
                <PasswordInputWithToggle
                  id="secret_key"
                  show={showSecretKey}
                  onToggle={() => setShowSecretKey(!showSecretKey)}
                  register={form.register}
                  placeholder="Enter secret key"
                  required
                  className="h-10 text-sm pr-10"
                  error={form.formState.errors.secret_key?.message as string}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="auth_token" className="text-sm font-medium">
                Webhook Auth Token (Optional)
              </Label>
              <PasswordInputWithToggle
                id="auth_token"
                show={showAuthToken}
                onToggle={() => setShowAuthToken(!showAuthToken)}
                register={form.register}
                placeholder="Same token as in the Steadfast webhook settings"
                className="h-10 text-sm pr-10"
                error={form.formState.errors.auth_token?.message as string}
              />
              <p className="text-xs text-muted-foreground">
                Copy the auth token from the Steadfast panel&apos;s webhook
                settings. Once saved, webhooks without this token are refused.
                Leave empty to accept all webhooks.
              </p>
            </div>
          </>
        );

      case "Redx":
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name" className="text-sm font-medium">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label" className="text-sm font-medium">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 sm:p-4 border rounded-lg">
              <div className="space-y-0.5 sm:space-y-1">
                <Label htmlFor="sandbox" className="text-sm font-medium">
                  Sandbox Mode
                </Label>
                <p className="text-[10px] sm:text-sm text-muted-foreground">
                  Enable for testing
                </p>
              </div>
              <Switch
                id="sandbox"
                checked={form.watch("sandbox")}
                onCheckedChange={(checked) => form.setValue("sandbox", checked)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="access_token" className="text-sm font-medium">
                Access Token *
              </Label>
              <div className="relative">
                <Input
                  id="access_token"
                  {...form.register("access_token")}
                  placeholder="Enter Redx access token"
                  className="font-mono text-xs sm:text-sm pr-10 h-8 sm:h-9"
                  required
                  type={showAccessToken ? "text" : "password"}
                />
                <button
                  type="button"
                  onClick={() => setShowAccessToken(!showAccessToken)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showAccessToken ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.access_token && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {form.formState.errors.access_token.message as string}
                </p>
              )}
            </div>
          </>
        );

      case "Pathao":
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name" className="text-sm font-medium">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label" className="text-sm font-medium">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="store_id" className="text-sm font-medium">
                  Store ID *
                </Label>
                <Input
                  id="store_id"
                  {...form.register("store_id")}
                  placeholder="Production store ID"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.store_id && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.store_id.message as string}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client_id" className="text-sm font-medium">
                  Client ID *
                </Label>
                <Input
                  id="client_id"
                  {...form.register("client_id")}
                  placeholder="Enter client ID"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.client_id && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.client_id.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_secret" className="text-sm font-medium">
                  Client Secret *
                </Label>
                <PasswordInputWithToggle
                  id="client_secret"
                  show={showClientSecret}
                  onToggle={() => setShowClientSecret(!showClientSecret)}
                  register={form.register}
                  placeholder="Enter client secret"
                  required
                  className="h-10 text-sm pr-10"
                  error={form.formState.errors.client_secret?.message as string}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium">
                  Username *
                </Label>
                <Input
                  id="username"
                  {...form.register("username")}
                  placeholder="Enter username"
                  required
                  className="h-10 text-sm"
                />
                {form.formState.errors.username && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.username.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password *
                </Label>
                <PasswordInputWithToggle
                  id="password"
                  show={showPassword}
                  onToggle={() => setShowPassword(!showPassword)}
                  register={form.register}
                  placeholder="Enter password"
                  required
                  className="h-10 text-sm pr-10"
                  error={form.formState.errors.password?.message as string}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="webhook_integration_secret"
                className="text-sm font-medium"
              >
                Webhook Integration Secret
              </Label>
              <PasswordInputWithToggle
                id="webhook_integration_secret"
                show={showIntegrationSecret}
                onToggle={() => setShowIntegrationSecret(!showIntegrationSecret)}
                register={form.register}
                placeholder="Copy from Pathao → Developer's API → Webhook Integration"
                className="h-10 text-sm pr-10"
              />
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                Pathao checks that our webhook replies with this value. The
                webhook secret we send to Pathao is generated automatically and
                shown in the account list after saving.
              </p>
            </div>

          </>
        );

      default:
        return null;
    }
  };

  const activeCount = accounts.filter((a) => a.is_active).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="border-b bg-muted/30 px-5 py-4 pr-12 text-left sm:px-6">
          <div className="flex items-center gap-3">
            {partner.icon ? (
              <Image
                src={partner.icon}
                alt={partner.name}
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-xl border bg-white object-contain p-1.5"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Truck className="h-5 w-5 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg">
                {partner.name} Accounts
              </DialogTitle>
              <DialogDescription className="text-sm">
                Add and manage the accounts used to send orders.
              </DialogDescription>
            </div>
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <Badge variant="outline">{accounts.length} total</Badge>
              <Badge className="bg-green-600 hover:bg-green-600">
                {activeCount} active
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Accounts list */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">
                Existing accounts
              </h3>
              {!showAddForm && (
                <Button size="sm" onClick={() => setShowAddForm(true)}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add account
                </Button>
              )}
            </div>

            {accounts.length === 0 ? (
              <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                  <Users className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">No accounts yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add an account to start sending orders to {partner.name}.
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className={cn(
                      "rounded-xl border bg-card p-4 shadow-sm transition-colors",
                      editingAccount?.id === account.id &&
                        "border-primary ring-2 ring-primary/20",
                    )}
                  >
                    <div className="flex flex-wrap items-start gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold uppercase",
                          account.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {account.account_name.trim().charAt(0) || "?"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-medium">
                            {account.account_name}
                          </span>
                          {account.account_label && (
                            <Badge variant="secondary" className="font-normal">
                              {account.account_label}
                            </Badge>
                          )}
                          {account.is_active ? (
                            <Badge className="bg-green-600 hover:bg-green-600">
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <XCircle className="mr-1 h-3 w-3" />
                              Inactive
                            </Badge>
                          )}
                          {partner.name === "Pathao" && account.sandbox && (
                            <Badge variant="outline">Sandbox</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Added {new Date(account.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditAccount(account)}
                        >
                          <Edit className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAccount(account.id)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    {partner.name === "Pathao" && (
                      <div className="mt-4 rounded-lg border bg-muted/40 p-3">
                        <WebhookSecretField
                          secret={account.webhook_secret}
                          regenerating={regeneratingSecretFor === account.id}
                          onRegenerate={() => regenerateWebhookSecret(account)}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Add / edit form */}
          {showAddForm && (
            <section className="overflow-hidden rounded-xl border">
              <div className="border-b bg-muted/30 px-4 py-3 sm:px-5">
                <h3 className="font-semibold">
                  {editingAccount
                    ? `Edit "${editingAccount.account_name}"`
                    : "Add new account"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {editingAccount
                    ? "Update the account details below."
                    : `Enter the credentials of a ${partner.name} account.`}
                </p>
              </div>
              <form
                onSubmit={form.handleSubmit(onSubmit as any)}
                className="space-y-5 p-4 sm:p-5"
              >
                {renderAccountFields()}

                <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="is_active" className="text-sm font-medium">
                      Active
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Only active accounts can be used to send orders.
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

                <div className="flex justify-end gap-2 border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    {editingAccount ? "Save changes" : "Add account"}
                  </Button>
                </div>
              </form>
            </section>
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Account</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this account? This action cannot
                be undone. Any orders sent using this account will not be
                affected, but you won&apos;t be able to send new orders with this
                account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteAccount}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
