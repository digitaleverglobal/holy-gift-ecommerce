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
import { Textarea } from "@/components/ui/textarea";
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

export function DeliveryPartnerAccountsDialog({
  partner,
  open,
  onOpenChange,
  onUpdate,
}: DeliveryPartnerAccountsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<DeliveryPartnerAccount[]>([]);
  const [editingAccount, setEditingAccount] = useState<DeliveryPartnerAccount | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);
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
    resolver: zodResolver(getValidationSchema()),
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
        `/api/admin/delivery-partners/${partner._id}/accounts`
      );
      const data = await response.json();
      if (data.success) {
        setAccounts(data.data.accounts || []);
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
        }
      );

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || "Failed to delete account");
      }

      toast.success("Account deleted successfully");
      setDeleteDialogOpen(false);
      setDeletingAccountId(null);
      fetchAccounts();
      onUpdate({ ...partner, accounts: accounts.filter((a) => a.id !== deletingAccountId) });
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
        editingAccount ? "Account updated successfully" : "Account added successfully"
      );
      resetForm();
      fetchAccounts();

      // Update parent
      if (result.data.account) {
        const updatedAccounts = editingAccount
          ? accounts.map((a) => (a.id === editingAccount.id ? result.data.account : a))
          : [...accounts, result.data.account];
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name">Account Name *</Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account, Dhaka Branch"
                  required
                />
                {form.formState.errors.account_name && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label">Label (Optional)</Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary, Backup"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="api_key">API Key *</Label>
                <Input
                  id="api_key"
                  {...form.register("api_key")}
                  placeholder="Enter Steadfast API key"
                  type="password"
                  required
                />
                {form.formState.errors.api_key && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.api_key.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="secret_key">Secret Key *</Label>
                <Input
                  id="secret_key"
                  {...form.register("secret_key")}
                  placeholder="Enter Steadfast secret key"
                  type="password"
                  required
                />
                {form.formState.errors.secret_key && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.secret_key.message as string}
                  </p>
                )}
              </div>
            </div>
          </>
        );

      case "Redx":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name">Account Name *</Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account, Dhaka Branch"
                  required
                />
                {form.formState.errors.account_name && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label">Label (Optional)</Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary, Backup"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-1">
                <Label htmlFor="sandbox">Sandbox Mode</Label>
                <p className="text-sm text-muted-foreground">Enable for testing environment</p>
              </div>
              <Switch
                id="sandbox"
                checked={form.watch("sandbox")}
                onCheckedChange={(checked) => form.setValue("sandbox", checked)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="access_token">Access Token *</Label>
              <Textarea
                id="access_token"
                {...form.register("access_token")}
                placeholder="Enter Redx access token"
                className="min-h-[100px] font-mono text-sm"
                required
              />
              {form.formState.errors.access_token && (
                <p className="text-sm text-red-600 flex items-center gap-1">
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_name">Account Name *</Label>
                <Input
                  id="account_name"
                  {...form.register("account_name")}
                  placeholder="e.g., Main Account, Dhaka Branch"
                  required
                />
                {form.formState.errors.account_name && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.account_name.message as string}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_label">Label (Optional)</Label>
                <Input
                  id="account_label"
                  {...form.register("account_label")}
                  placeholder="e.g., Primary, Backup"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="test_store_id">Test Store ID</Label>
                <Input
                  id="test_store_id"
                  {...form.register("test_store_id")}
                  placeholder="Test store ID (optional)"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="store_id">Store ID *</Label>
                <Input
                  id="store_id"
                  {...form.register("store_id")}
                  placeholder="Production store ID"
                  required
                />
                {form.formState.errors.store_id && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.store_id.message as string}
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
                {form.formState.errors.client_id && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.client_id.message as string}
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
                {form.formState.errors.client_secret && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.client_secret.message as string}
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
                {form.formState.errors.username && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.username.message as string}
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
                {form.formState.errors.password && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.password.message as string}
                  </p>
                )}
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Manage Accounts for {partner.name}
          </DialogTitle>
          <DialogDescription>
            Add and manage multiple {partner.name} accounts. When sending orders, you can
            choose which account to use.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Accounts List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Existing Accounts</span>
                <Badge variant="outline">{accounts.length} Account(s)</Badge>
              </CardTitle>
              <CardDescription>
                {accounts.filter((a) => a.is_active).length} active account(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {accounts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No accounts configured yet. Click "Add Account" to create one.
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-3 w-3 rounded-full ${
                            account.is_active ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {account.account_name}
                            {account.account_label && (
                              <Badge variant="secondary" className="text-xs">
                                {account.account_label}
                              </Badge>
                            )}
                            {account.is_active ? (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">
                                <XCircle className="h-3 w-3 mr-1" />
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Added {new Date(account.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditAccount(account)}
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAccount(account.id)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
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
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingAccount ? "Edit Account" : "Add New Account"}
                </CardTitle>
                <CardDescription>
                  {editingAccount
                    ? "Update the account details below"
                    : `Configure a new ${partner.name} account`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {renderAccountFields()}

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <Label htmlFor="is_active">Active Status</Label>
                      <p className="text-sm text-muted-foreground">
                        Enable or disable this account for order processing
                      </p>
                    </div>
                    <Switch
                      id="is_active"
                      checked={form.watch("is_active")}
                      onCheckedChange={(checked) => form.setValue("is_active", checked)}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      <Save className="h-4 w-4 mr-2" />
                      {editingAccount ? "Update Account" : "Add Account"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Button onClick={() => setShowAddForm(true)} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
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
                Are you sure you want to delete this account? This action cannot be undone.
                Any orders sent using this account will not be affected, but you won't be
                able to send new orders with this account.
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
