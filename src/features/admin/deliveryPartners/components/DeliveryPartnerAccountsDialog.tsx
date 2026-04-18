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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
} from "lucide-react";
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
  access_token?: string;
  sandbox?: boolean;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;
  test_store_id?: string;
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
        <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1 mt-1">
          <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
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
  const [showAccessToken, setShowAccessToken] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    access_token: "",
    sandbox: false,
    store_id: "",
    client_id: "",
    client_secret: "",
    username: "",
    password: "",
    test_store_id: "",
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
      access_token: account.access_token || "",
      sandbox: account.sandbox || false,
      store_id: account.store_id || "",
      client_id: account.client_id || "",
      client_secret: account.client_secret || "",
      username: account.username || "",
      password: account.password || "",
      test_store_id: account.test_store_id || "",
    });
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_name" className="text-xs sm:text-sm">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_label" className="text-xs sm:text-sm">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="api_key" className="text-xs sm:text-sm">
                  API Key *
                </Label>
                <PasswordInputWithToggle
                  id="api_key"
                  show={showApiKey}
                  onToggle={() => setShowApiKey(!showApiKey)}
                  register={form.register}
                  placeholder="Enter API key"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm pr-10"
                  error={form.formState.errors.api_key?.message as string}
                />
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="secret_key" className="text-xs sm:text-sm">
                  Secret Key *
                </Label>
                <PasswordInputWithToggle
                  id="secret_key"
                  show={showSecretKey}
                  onToggle={() => setShowSecretKey(!showSecretKey)}
                  register={form.register}
                  placeholder="Enter secret key"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm pr-10"
                  error={form.formState.errors.secret_key?.message as string}
                />
              </div>
            </div>
          </>
        );

      case "Redx":
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_name" className="text-xs sm:text-sm">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_label" className="text-xs sm:text-sm">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 sm:p-4 border rounded-lg">
              <div className="space-y-0.5 sm:space-y-1">
                <Label htmlFor="sandbox" className="text-xs sm:text-sm">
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

            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="access_token" className="text-xs sm:text-sm">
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
                <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  {form.formState.errors.access_token.message as string}
                </p>
              )}
            </div>
          </>
        );

      case "Pathao":
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_name" className="text-xs sm:text-sm">
                  Account Name *
                </Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.account_name && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="account_label" className="text-xs sm:text-sm">
                  Label (Optional)
                </Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary"
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="test_store_id" className="text-xs sm:text-sm">
                  Test Store ID
                </Label>
                <Input
                  id="test_store_id"
                  {...form.register("test_store_id")}
                  placeholder="Test store ID"
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="store_id" className="text-xs sm:text-sm">
                  Store ID *
                </Label>
                <Input
                  id="store_id"
                  {...form.register("store_id")}
                  placeholder="Production store ID"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.store_id && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.store_id.message as string}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="client_id" className="text-xs sm:text-sm">
                  Client ID *
                </Label>
                <Input
                  id="client_id"
                  {...form.register("client_id")}
                  placeholder="Enter client ID"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.client_id && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.client_id.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="client_secret" className="text-xs sm:text-sm">
                  Client Secret *
                </Label>
                <PasswordInputWithToggle
                  id="client_secret"
                  show={showClientSecret}
                  onToggle={() => setShowClientSecret(!showClientSecret)}
                  register={form.register}
                  placeholder="Enter client secret"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm pr-10"
                  error={form.formState.errors.client_secret?.message as string}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="username" className="text-xs sm:text-sm">
                  Username *
                </Label>
                <Input
                  id="username"
                  {...form.register("username")}
                  placeholder="Enter username"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                {form.formState.errors.username && (
                  <p className="text-[10px] sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {form.formState.errors.username.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="password" className="text-xs sm:text-sm">
                  Password *
                </Label>
                <PasswordInputWithToggle
                  id="password"
                  show={showPassword}
                  onToggle={() => setShowPassword(!showPassword)}
                  register={form.register}
                  placeholder="Enter password"
                  required
                  className="h-8 sm:h-9 text-xs sm:text-sm pr-10"
                  error={form.formState.errors.password?.message as string}
                />
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw]  max-h-[90vh] overflow-y-auto p-3 sm:p-6">
        <DialogHeader className="pb-2 sm:pb-4">
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
            Manage {partner.name} Accounts
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Add and manage multiple accounts for order processing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6">
          {/* Accounts List */}
          <Card>
            <CardHeader className="p-3 sm:p-6 pb-2 sm:pb-4">
              <CardTitle className="text-sm sm:text-lg flex items-center justify-between">
                <span>Existing Accounts</span>
                <Badge variant="outline" className="text-xs">
                  {accounts.length}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {accounts.filter((a) => a.is_active).length} active
              </CardDescription>
            </CardHeader>
            <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
              {accounts.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-muted-foreground text-xs sm:text-sm">
                  No accounts yet. Add one below.
                </div>
              ) : (
                <div className="space-y-2 sm:space-y-3">
                  {accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 sm:p-4 border rounded-lg hover:bg-muted/50 transition-colors gap-2 sm:gap-3"
                    >
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        <div
                          className={`h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full flex-shrink-0 ${
                            account.is_active ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-xs sm:text-sm flex flex-wrap items-center gap-1 sm:gap-2">
                            <span className="truncate">
                              {account.account_name}
                            </span>
                            {account.account_label && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] sm:text-xs px-1.5 py-0"
                              >
                                {account.account_label}
                              </Badge>
                            )}
                            {account.is_active ? (
                              <Badge
                                variant="default"
                                className="text-[10px] sm:text-xs px-1.5 py-0"
                              >
                                <CheckCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" />
                                Active
                              </Badge>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="text-[10px] sm:text-xs px-1.5 py-0"
                              >
                                <XCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" />
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] sm:text-sm text-muted-foreground">
                            {new Date(account.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditAccount(account)}
                          className="h-7 sm:h-8 text-xs px-2 sm:px-3"
                        >
                          <Edit className="h-3 w-3 sm:mr-1" />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAccount(account.id)}
                          className="h-7 sm:h-8 text-xs px-2 sm:px-3"
                        >
                          <Trash2 className="h-3 w-3 sm:mr-1" />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add/Edit Account Form */}
          {showAddForm ? (
            <Card>
              <CardHeader className="p-3 sm:p-6 pb-2 sm:pb-4">
                <CardTitle className="text-sm sm:text-lg">
                  {editingAccount ? "Edit Account" : "Add New Account"}
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {editingAccount
                    ? "Update the account details"
                    : `Configure a new ${partner.name} account`}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
                <form
                  onSubmit={form.handleSubmit(onSubmit as any)}
                  className="space-y-3 sm:space-y-4"
                >
                  {renderAccountFields()}

                  <div className="flex items-center justify-between p-2.5 sm:p-4 border rounded-lg">
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="is_active" className="text-xs sm:text-sm">
                        Active Status
                      </Label>
                      <p className="text-[10px] sm:text-sm text-muted-foreground">
                        Enable for order processing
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

                  <div className="flex justify-end gap-2 sm:gap-3 pt-3 sm:pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      disabled={loading}
                      className="h-8 sm:h-9 text-xs sm:text-sm px-3 sm:px-4"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading}
                      className="h-8 sm:h-9 text-xs sm:text-sm px-3 sm:px-4"
                    >
                      {loading && (
                        <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 animate-spin" />
                      )}
                      <Save className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                      {editingAccount ? "Update" : "Add"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Button
              onClick={() => setShowAddForm(true)}
              className="w-full h-9 sm:h-10 text-xs sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
              Add New Account
            </Button>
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
                affected, but you won't be able to send new orders with this
                account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeleteAccount}>
                Delete Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
