"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Check,
  Copy,
  Loader2,
  Settings,
  Truck,
  CheckCircle,
  XCircle,
  Users,
} from "lucide-react";
import { DeliveryPartner } from "../types/deliveryPartners.types";
import { toast } from "sonner";
import { DeliveryPartnerEditDialog } from "./DeliveryPartnerEditDialog";
import { DeliveryPartnerAccountsDialog } from "./DeliveryPartnerAccountsDialog";
import { updateDeliveryPartner } from "../lib/api/delivery-partnerMutations";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

export function DeliveryPartnerManager({
  deliveryPartners,
  webhookUrls = {},
}: {
  deliveryPartners: DeliveryPartner[];
  // Callback URL per partner name, built on the server from BASE_URL.
  webhookUrls?: Partial<Record<string, string>>;
}) {
  const [partners, setPartners] = useState<DeliveryPartner[]>(deliveryPartners);
  const [editingPartner, setEditingPartner] = useState<DeliveryPartner | null>(
    null,
  );
  const [managingAccountsPartner, setManagingAccountsPartner] =
    useState<DeliveryPartner | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [copiedWebhookFor, setCopiedWebhookFor] = useState<string | null>(
    null,
  );
  const router = useRouter();

  const copyWebhookUrl = async (partnerName: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedWebhookFor(partnerName);
      toast.success("Webhook callback URL copied");
      setTimeout(() => setCopiedWebhookFor(null), 2000);
    } catch {
      toast.error("Could not copy. Please copy the URL manually.");
    }
  };

  // Sync with prop changes
  useEffect(() => {
    setPartners(deliveryPartners);
  }, [deliveryPartners]);

  const handleStatusToggle = async (
    partner: DeliveryPartner,
    newStatus: boolean,
  ) => {
    try {
      setUpdatingStatus(partner._id);

      // Call the API to update the partner status
      const response = await updateDeliveryPartner(partner._id, {
        name: partner.name,
        is_active: newStatus,
      });

      // Check if the API call was successful
      if (response && response.data) {
        // Update the local state with the new status
        setPartners((prev) =>
          prev.map((p) =>
            p._id === partner._id ? { ...p, is_active: newStatus } : p,
          ),
        );

        toast.success(
          `${partner.name} is now ${newStatus ? "active" : "inactive"}`,
        );
      } else {
        throw new Error("API response indicates failure");
      }
    } catch (error: any) {
      console.error("Error updating partner status:", error);
      toast.error(
        error?.message || "Failed to update partner status. Please try again.",
      );

      // Don't update local state on error - the switch will stay in original position
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handlePartnerUpdate = (updatedPartner: DeliveryPartner) => {
    // Update local state immediately
    setPartners((prev) =>
      prev.map((p) => (p._id === updatedPartner._id ? updatedPartner : p)),
    );

    // Refresh router to sync with server state
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Delivery Partners
          </h1>
          <p className="text-muted-foreground">
            Manage your delivery partner integrations and configurations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            {partners.filter((p) => p.is_active).length} Active
          </Badge>
          <Badge variant="secondary" className="text-sm">
            {partners.length} Total
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {partners.map((partner) => (
          <Card key={partner._id} className="relative overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {partner.icon ? (
                    <Image
                      src={partner.icon || "/placeholder.svg"}
                      alt={partner.name}
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-lg object-contain bg-white p-1 border"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                      <Truck className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-lg">{partner.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      {partner.is_active ? (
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
                  </div>
                </div>
                <div className="relative">
                  <Switch
                    checked={partner.is_active}
                    onCheckedChange={(checked) => {
                      console.log(
                        `Switch toggled for ${partner.name}: ${partner.is_active} -> ${checked}`,
                      );
                      handleStatusToggle(partner, checked);
                    }}
                    disabled={updatingStatus === partner._id}
                    className="cursor-pointer"
                  />
                  {updatingStatus === partner._id && (
                    <Skeleton className="absolute inset-0 h-6 w-11 rounded-full" />
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <CardDescription className="text-sm leading-relaxed">
                {partner.description}
              </CardDescription>

              <div className="space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                  Accounts
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-3 w-3 text-muted-foreground" />
                  <span className="text-sm">
                    {partner.accounts?.length || 0} account(s) configured
                  </span>
                  {partner.accounts && partner.accounts.length > 0 && (
                    <Badge variant="outline" className="text-xs">
                      {partner.accounts.filter((a) => a.is_active).length}{" "}
                      active
                    </Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                  Configuration Status
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {partner.name === "Steadfast Delivery" && (
                    <>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.api_key ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.api_key ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        API Key
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.secret_key ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.secret_key ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Secret Key
                      </div>
                    </>
                  )}

                  {partner.name === "Redx" && (
                    <>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.access_token
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.access_token ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Access Token
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.sandbox !== undefined
                            ? "text-green-600"
                            : "text-gray-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.sandbox !== undefined
                              ? "bg-green-600"
                              : "bg-gray-600"
                          }`}
                        />
                        {partner.sandbox ? "Sandbox" : "Production"}
                      </div>
                    </>
                  )}

                  {partner.name === "Pathao" && (
                    <>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.store_id ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.store_id ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Store ID
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.client_id ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.client_id ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Client ID
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.username ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.username ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Username
                      </div>
                      <div
                        className={`flex items-center gap-1 ${
                          partner.password ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            partner.password ? "bg-green-600" : "bg-red-600"
                          }`}
                        />
                        Password
                      </div>
                    </>
                  )}
                </div>
              </div>

              {partner.name in webhookUrls && (
                <div className="space-y-2">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                    Webhook Callback URL
                  </div>
                  {webhookUrls[partner.name] ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={webhookUrls[partner.name]}
                        readOnly
                        onFocus={(event) => event.currentTarget.select()}
                        className="h-8 text-xs font-mono bg-muted"
                        aria-label={`${partner.name} webhook callback URL`}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          copyWebhookUrl(
                            partner.name,
                            webhookUrls[partner.name] as string,
                          )
                        }
                        className="h-8 w-8 p-0 shrink-0"
                        aria-label="Copy webhook callback URL"
                      >
                        {copiedWebhookFor === partner.name ? (
                          <Check className="h-3 w-3 text-green-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-red-600">
                      BASE_URL is not set on the server, so the callback URL
                      cannot be shown.
                    </p>
                  )}
                  {partner.name === "Pathao" && (
                    <p className="text-xs text-muted-foreground">
                      Each account has its own webhook secret. Open Accounts to
                      copy it into the Pathao panel.
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-xs text-muted-foreground">
                  Updated {new Date(partner.updated_at).toLocaleDateString()}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setManagingAccountsPartner(partner)}
                    className="h-8"
                  >
                    <Users className="h-3 w-3 mr-1" />
                    Accounts
                  </Button>
                  {/* <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingPartner(partner)}
                    className="h-8"
                  >
                    <Settings className="h-3 w-3 mr-1" />
                    Configure
                  </Button> */}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editingPartner && (
        <DeliveryPartnerEditDialog
          partner={editingPartner}
          open={!!editingPartner}
          onOpenChange={(open) => !open && setEditingPartner(null)}
          onUpdate={handlePartnerUpdate}
        />
      )}

      {managingAccountsPartner && (
        <DeliveryPartnerAccountsDialog
          partner={managingAccountsPartner}
          open={!!managingAccountsPartner}
          onOpenChange={(open) => !open && setManagingAccountsPartner(null)}
          onUpdate={handlePartnerUpdate}
        />
      )}
    </div>
  );
}
