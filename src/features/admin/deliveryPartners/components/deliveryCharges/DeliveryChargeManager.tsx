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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  MapPin,
  DollarSign,
  RefreshCw,
  Save,
  Settings,
} from "lucide-react";
import { DeliveryCharge } from "../../types/deliveryPartners.types";
import { getDeliveryCharges } from "../../lib/api/delivery-charge";
import { toast } from "sonner";
import { updateDeliveryCharge } from "../../lib/api/delivery-partnerMutations";

export function DeliveryChargeManager({
  deliveryCharges,
}: {
  deliveryCharges: DeliveryCharge[];
}) {
  const [charges, setCharges] = useState<DeliveryCharge[]>(deliveryCharges);
  const [updating, setUpdating] = useState<string | null>(null);
  const [editingCharge, setEditingCharge] = useState<DeliveryCharge | null>(
    null
  );
  const [formData, setFormData] = useState({
    amount: 0,
    refundable: false,
    status: "active" as "active" | "inactive",
  });
  const [freeDeliverySettings, setFreeDeliverySettings] = useState({
    cart_total_free_delivery_enabled: false,
    cart_total_free_delivery_minimum: 0,
  });
  const [savingFreeDelivery, setSavingFreeDelivery] = useState(false);

  useEffect(() => {
    fetch("/api/admin/delivery-settings", { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        if (result.success && result.data) {
          setFreeDeliverySettings({
            cart_total_free_delivery_enabled:
              result.data.cart_total_free_delivery_enabled === true,
            cart_total_free_delivery_minimum: Number(
              result.data.cart_total_free_delivery_minimum || 0,
            ),
          });
        }
      })
      .catch(() => toast.error("Failed to load free delivery settings"));
  }, []);

  const saveFreeDeliverySettings = async () => {
    setSavingFreeDelivery(true);
    try {
      const response = await fetch("/api/admin/delivery-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(freeDeliverySettings),
      });
      if (!response.ok) throw new Error("Save failed");
      toast.success("Free delivery settings updated");
    } catch {
      toast.error("Failed to update free delivery settings");
    } finally {
      setSavingFreeDelivery(false);
    }
  };

  const handleStatusToggle = async (charge: DeliveryCharge) => {
    try {
      setUpdating(charge._id);
      const newStatus = charge.status === "active" ? "inactive" : "active";

      await updateDeliveryCharge({
        status: newStatus,
        location: charge.location,
      });

      setCharges((prev) =>
        prev.map((c) =>
          c._id === charge._id ? { ...c, status: newStatus } : c
        )
      );

      toast.success("Status updated successfully");
    } catch (error) {
      toast.error("Failed to update status");
    } finally {
      setUpdating(null);
    }
  };

  const handleEdit = (charge: DeliveryCharge) => {
    setEditingCharge(charge);
    setFormData({
      amount: charge.amount,
      refundable: charge.refundable,
      status: charge.status,
    });
  };

  const handleSave = async () => {
    if (!editingCharge) return;

    try {
      setUpdating(editingCharge._id);

      console.log("formData:", formData);
      const data = {
        location: editingCharge.location,
        amount: formData.amount,
        refundable: formData.refundable,
        status: formData.status,
      };

      await updateDeliveryCharge(data);

      setCharges((prev) =>
        prev.map((c) =>
          c._id === editingCharge._id ? { ...c, ...formData } : c
        )
      );

      setEditingCharge(null);
      toast.success("Delivery charge updated successfully");
    } catch (error) {
      toast.error("Failed to update delivery charge");
    } finally {
      setUpdating(null);
    }
  };

  const getLocationDisplay = (location: string) => {
    return location === "inside_dhaka" ? "Inside Dhaka" : "Outside Dhaka";
  };

  const getLocationIcon = (location: string) => {
    return location === "inside_dhaka" ? "🏙️" : "🌍";
  };

  return (
    <div className="space-y-6 mt-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Delivery Charges
          </h1>
          <p className="text-muted-foreground">
            Manage delivery charges for different locations
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {charges.map((charge) => (
          <Card key={charge._id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">
                    {getLocationIcon(charge.location)}
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      {getLocationDisplay(charge.location)}
                    </CardTitle>
                    <CardDescription>
                      Delivery charge configuration
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      charge.status === "active" ? "default" : "secondary"
                    }
                  >
                    {charge.status}
                  </Badge>
                  <Switch
                    checked={charge.status === "active"}
                    onCheckedChange={() => handleStatusToggle(charge)}
                    disabled={updating === charge._id}
                    className="cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {editingCharge?._id === charge._id ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`amount-${charge._id}`}>Amount (৳)</Label>
                    <Input
                      id={`amount-${charge._id}`}
                      type="number"
                      min="0"
                      value={formData.amount}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          amount: Number.parseFloat(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id={`refundable-${charge._id}`}
                      checked={formData.refundable}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({
                          ...prev,
                          refundable: checked,
                        }))
                      }
                    />
                    <Label htmlFor={`refundable-${charge._id}`}>
                      Refundable
                    </Label>
                  </div>

                  <Separator />

                  <div className="flex gap-2">
                    <Button
                      onClick={handleSave}
                      disabled={updating === charge._id}
                      size="sm"
                    >
                      {updating === charge._id ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                    <Button
                      onClick={() => setEditingCharge(null)}
                      variant="outline"
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Amount:
                      </span>
                    </div>
                    <span className="font-semibold">৳{charge.amount}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Refundable:
                      </span>
                    </div>
                    <Badge
                      variant={charge.refundable ? "default" : "secondary"}
                    >
                      {charge.refundable ? "Yes" : "No"}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Location:
                      </span>
                    </div>
                    <span className="text-sm">
                      {charge.location.replace("_", " ")}
                    </span>
                  </div>

                  <Separator />
                  <div className=" flex justify-end">
                    <Button
                      onClick={() => handleEdit(charge)}
                      variant="outline"
                      size="sm"
                      className="w-fit"
                    >
                      <Settings className="h-4 w-4 " />
                      Edit Configuration
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cart-total free delivery</CardTitle>
          <CardDescription>
            Waive the delivery charge when the cart merchandise total reaches the configured amount.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-4">
            <Label htmlFor="cart-total-free-delivery">Enable cart-total rule</Label>
            <Switch
              id="cart-total-free-delivery"
              checked={freeDeliverySettings.cart_total_free_delivery_enabled}
              onCheckedChange={(checked) =>
                setFreeDeliverySettings((current) => ({
                  ...current,
                  cart_total_free_delivery_enabled: checked,
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="free-delivery-minimum">Minimum cart total (৳)</Label>
            <Input
              id="free-delivery-minimum"
              type="number"
              min="0"
              value={freeDeliverySettings.cart_total_free_delivery_minimum}
              onChange={(event) =>
                setFreeDeliverySettings((current) => ({
                  ...current,
                  cart_total_free_delivery_minimum:
                    Number.parseFloat(event.target.value) || 0,
                }))
              }
            />
          </div>
          <Button onClick={saveFreeDeliverySettings} disabled={savingFreeDelivery}>
            {savingFreeDelivery && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save free delivery settings
          </Button>
        </CardContent>
      </Card>

      {charges.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              No delivery charges configured
            </h3>
            <p className="text-muted-foreground text-center">
              Configure delivery charges for inside and outside Dhaka locations.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
