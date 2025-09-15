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
import {
  Edit,
  Settings,
  CreditCard,
  Smartphone,
  Truck,
  List,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { IPaymentGateway, IUpdateGatewayData } from "../types/gatewayTypes";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UpdateGatewaySchema } from "../validation/paymentGatewayZodSchema";
import { updatePaymentGateway } from "../lib/getwayMutations";

const getGatewayIcon = (type: string) => {
  switch (type) {
    case "bkash":
      return <Smartphone className="h-5 w-5 text-purple-500" />;
    case "sslcommerz":
      return <CreditCard className="h-5 w-5 text-blue-500" />;
    case "cod":
      return <Truck className="h-5 w-5 text-green-500" />;
    default:
      return <Settings className="h-5 w-5 text-gray-500" />;
  }
};

const getChargeOptionLabel = (option: string) => {
  switch (option) {
    case "full_payment":
      return "Full Payment";
    case "delivery_charge_only":
      return "Delivery Charge Only";
    case "percentage":
      return "Percentage";
    case "fixed_amount":
      return "Fixed Amount";
    default:
      return "Not Set";
  }
};

const chargeOptions = [
  {
    value: "full_payment",
    label: "Full Payment",
    description: "Customer pays the full amount",
  },
  {
    value: "delivery_charge_only",
    label: "Delivery Charge Only",
    description: "Customer pays only delivery charges",
  },
  {
    value: "percentage",
    label: "Percentage",
    description: "Customer pays a percentage of the total",
  },
  {
    value: "fixed_amount",
    label: "Fixed Amount",
    description: "Customer pays a fixed amount",
  },
];

interface GatewayEditFormProps {
  gateway: IPaymentGateway;
  onUpdate: (gateway: IPaymentGateway) => Promise<void>;
  existingGateways: IPaymentGateway[];
}

function GatewayEditForm({
  gateway,
  onUpdate,
  existingGateways,
}: GatewayEditFormProps) {
  const [formData, setFormData] = useState<Partial<IPaymentGateway>>({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (gateway) {
      setFormData({ ...gateway });
      setErrors({});
    }
  }, [gateway]);

  const getUnavailableChargeOptions = () => {
    if (gateway.type === "cod") return [];

    return existingGateways
      .filter((g) => g._id !== gateway._id && g.charge_option)
      .map((g) => g.charge_option!);
  };

  const unavailableOptions = getUnavailableChargeOptions();

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    try {
      UpdateGatewaySchema.parse(formData);
      setErrors({});
      return true;
    } catch (error: any) {
      const newErrors: Record<string, string> = {};
      error.errors?.forEach((err: any) => {
        newErrors[err.path[0]] = err.message;
      });
      setErrors(newErrors);
      return false;
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error("Please fix the validation errors.");
      return;
    }

    setLoading(true);
    try {
      console.log("[v0] Updating gateway with data:", formData);

      const updateData: IUpdateGatewayData = {
        type: formData.type!,
        status: formData.status,
        charge_option: formData.charge_option,
        title: formData.title,
        description: formData.description,
      };

      if (formData.type === "bkash") {
        updateData.app_key = formData.app_key;
        updateData.app_secret = formData.app_secret;
        updateData.username = formData.username;
        updateData.password = formData.password;
      } else if (formData.type === "sslcommerz") {
        updateData.store_id = formData.store_id;
        updateData.store_password = formData.store_password;
      }

      if (formData.charge_option === "percentage") {
        updateData.percentage_value = formData.percentage_value;
      } else if (formData.charge_option === "fixed_amount") {
        updateData.fixed_amount = formData.fixed_amount;
      }

      const result = await updatePaymentGateway(
        String(gateway._id),
        updateData
      );

      console.log("[v0] Gateway update result:", result);

      if (result.success) {
        toast.success("Gateway updated successfully");
        await onUpdate(result.data as IPaymentGateway);
      } else {
        throw new Error("Update failed");
      }
    } catch (error: any) {
      console.error("[v0] Update failed:", error);
      toast.error(
        error.message || "Failed to update payment gateway. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderCredentialFields = () => {
    switch (gateway.type) {
      case "bkash":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="app_key">App Key</Label>
              <Input
                id="app_key"
                value={formData.app_key || ""}
                onChange={(e) => handleInputChange("app_key", e.target.value)}
                placeholder="Enter bKash app key"
              />
              {errors.app_key && (
                <p className="text-sm text-destructive">{errors.app_key}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="app_secret">App Secret</Label>
              <Input
                id="app_secret"
                type="password"
                value={formData.app_secret || ""}
                onChange={(e) =>
                  handleInputChange("app_secret", e.target.value)
                }
                placeholder="Enter bKash app secret"
              />
              {errors.app_secret && (
                <p className="text-sm text-destructive">{errors.app_secret}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={formData.username || ""}
                onChange={(e) => handleInputChange("username", e.target.value)}
                placeholder="Enter bKash username"
              />
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={formData.password || ""}
                onChange={(e) => handleInputChange("password", e.target.value)}
                placeholder="Enter bKash password"
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>
          </div>
        );

      case "sslcommerz":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="store_id">Store ID</Label>
              <Input
                id="store_id"
                value={formData.store_id || ""}
                onChange={(e) => handleInputChange("store_id", e.target.value)}
                placeholder="Enter SSLCommerz store ID"
              />
              {errors.store_id && (
                <p className="text-sm text-destructive">{errors.store_id}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="store_password">Store Password</Label>
              <Input
                id="store_password"
                type="password"
                value={formData.store_password || ""}
                onChange={(e) =>
                  handleInputChange("store_password", e.target.value)
                }
                placeholder="Enter SSLCommerz store password"
              />
              {errors.store_password && (
                <p className="text-sm text-destructive">
                  {errors.store_password}
                </p>
              )}
            </div>
          </div>
        );

      case "cod":
        return (
          <div className="text-center py-8">
            <p className="text-gray-600">
              Cash on Delivery doesn't require any credentials.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  const renderChargeOptionFields = () => {
    if (gateway.type === "cod") {
      return (
        <div className="text-center py-4">
          <p className="text-gray-600">
            Cash on Delivery doesn't use charge options.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="space-y-3">
          <Label>Charge Option</Label>
          <RadioGroup
            value={formData.charge_option || ""}
            onValueChange={(value) => handleInputChange("charge_option", value)}
          >
            {chargeOptions.map((option) => {
              const isUnavailable = unavailableOptions.includes(
                option.value as any
              );
              return (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem
                    value={option.value}
                    id={option.value}
                    disabled={isUnavailable}
                  />
                  <div className="flex-1">
                    <Label
                      htmlFor={option.value}
                      className={`flex items-center justify-between ${
                        isUnavailable ? "text-gray-600" : ""
                      }`}
                    >
                      <div>
                        <span className="font-medium">{option.label}</span>
                        <p className="text-sm text-gray-600">
                          {option.description}
                        </p>
                      </div>
                      {isUnavailable && (
                        <Badge
                          variant="secondary"
                          className="ml-2 bg-gray-100 text-gray-800"
                        >
                          <AlertCircle className="h-3 w-3 mr-1" />
                          In Use
                        </Badge>
                      )}
                    </Label>
                  </div>
                </div>
              );
            })}
          </RadioGroup>
          {errors.charge_option && (
            <p className="text-sm text-red-600">{errors.charge_option}</p>
          )}
        </div>

        {formData.charge_option === "percentage" && (
          <div className="space-y-2">
            <Label htmlFor="percentage_value">Percentage Value (%)</Label>
            <Input
              id="percentage_value"
              type="number"
              min="1"
              max="100"
              value={formData.percentage_value || ""}
              onChange={(e) =>
                handleInputChange(
                  "percentage_value",
                  Number.parseFloat(e.target.value)
                )
              }
              placeholder="Enter percentage (1-100)"
            />
            {errors.percentage_value && (
              <p className="text-sm text-red-600">{errors.percentage_value}</p>
            )}
          </div>
        )}

        {formData.charge_option === "fixed_amount" && (
          <div className="space-y-2">
            <Label htmlFor="fixed_amount">Fixed Amount ($)</Label>
            <Input
              id="fixed_amount"
              type="number"
              min="0"
              step="0.01"
              value={formData.fixed_amount || ""}
              onChange={(e) =>
                handleInputChange(
                  "fixed_amount",
                  Number.parseFloat(e.target.value)
                )
              }
              placeholder="Enter fixed amount"
            />
            {errors.fixed_amount && (
              <p className="text-sm text-red-600">{errors.fixed_amount}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="">
        <div className="flex items-center space-x-2">
          <h3 className="text-xl font-semibold text-gray-800">
            Configure {gateway.title}
          </h3>
          <Badge
            variant={gateway.status === "active" ? "default" : "secondary"}
            className={
              gateway.status === "active"
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-800"
            }
          >
            {gateway.status.charAt(0).toUpperCase() + gateway.status.slice(1)}
          </Badge>
        </div>
        <p className="text-sm text-gray-600">
          Update the configuration for this payment gateway
        </p>
      </div>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-gray-100">
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-white"
            value="basic"
          >
            Basic Info
          </TabsTrigger>
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-white"
            value="credentials"
          >
            Credentials
          </TabsTrigger>
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-white"
            value="charges"
          >
            Charge Options
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-800">
                Basic Information
              </CardTitle>
              <CardDescription className="text-gray-600">
                Update the basic details of your payment gateway
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title || ""}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="Enter gateway title"
                />
                {errors.title && (
                  <p className="text-sm text-red-600">{errors.title}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description || ""}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  placeholder="Enter gateway description"
                  rows={3}
                />
                {errors.description && (
                  <p className="text-sm text-red-600">{errors.description}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status || ""}
                  onValueChange={(value) => handleInputChange("status", value)}
                >
                  <SelectTrigger className="border-gray-300">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-sm text-red-600">{errors.status}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="credentials" className="space-y-4">
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-800">
                Gateway Credentials
              </CardTitle>
              <CardDescription className="text-gray-600">
                Configure the authentication credentials for{" "}
                {gateway.type.toUpperCase()}
              </CardDescription>
            </CardHeader>
            <CardContent>{renderCredentialFields()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="charges" className="space-y-4">
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-800">
                Charge Configuration
              </CardTitle>
              <CardDescription className="text-gray-600">
                Set how customers will be charged when using this gateway
              </CardDescription>
            </CardHeader>
            <CardContent>{renderChargeOptionFields()}</CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end space-x-3">
        <Button
          variant="outline"
          onClick={() => setFormData({ ...gateway })}
          disabled={loading}
          className="border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Reset
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={loading}
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Update Gateway
        </Button>
      </div>
    </div>
  );
}

export default function PaymentGatewayManager({
  mockGateways,
}: {
  mockGateways: IPaymentGateway[];
}) {
  const [gateways, setGateways] = useState<IPaymentGateway[]>([]);
  const [selectedGateway, setSelectedGateway] =
    useState<IPaymentGateway | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setGateways(mockGateways);
      // Set the first gateway as default
      if (mockGateways.length > 0) {
        setSelectedGateway(mockGateways[0]);
      }
      setLoading(false);
    }, 1000);
  }, [mockGateways]);

  const handleEditGateway = (gateway: IPaymentGateway) => {
    setSelectedGateway(gateway);
  };

  const handleUpdateGateway = async (updatedGateway: IPaymentGateway) => {
    try {
      console.log("[v0] Gateway updated successfully:", updatedGateway);

      setGateways((prev) =>
        prev.map((gateway) =>
          gateway._id === updatedGateway._id ? updatedGateway : gateway
        )
      );

      toast.success("Gateway updated successfully");
    } catch (error: any) {
      console.error("[v0] Error in handleUpdateGateway:", error);
      toast.error("Failed to update gateway. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse border-gray-200">
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-2">
        <List className="h-6 w-6 text-indigo-600" />
        <h2 className="text-2xl font-bold text-gray-800">Payment Gateways</h2>
      </div>

      {gateways.length === 0 ? (
        <Card className="border-gray-200">
          <CardContent className="flex items-center justify-center py-8">
            <p className="text-gray-500">No gateways found</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gateways.map((gateway) => (
              <GatewayCard
                key={String(gateway._id)}
                gateway={gateway}
                onEdit={handleEditGateway}
                isSelected={selectedGateway?._id === gateway._id}
              />
            ))}
          </div>
          {selectedGateway && (
            <GatewayEditForm
              gateway={selectedGateway}
              onUpdate={handleUpdateGateway}
              existingGateways={gateways}
            />
          )}
        </>
      )}
    </div>
  );
}

interface GatewayCardProps {
  gateway: IPaymentGateway;
  onEdit: (gateway: IPaymentGateway) => void;
  isSelected: boolean;
}

function GatewayCard({ gateway, onEdit, isSelected }: GatewayCardProps) {
  return (
    <Card
      className={`transition-all hover:shadow-lg border-2 ${
        isSelected
          ? "border-indigo-400 bg-indigo-50"
          : "border-gray-200 hover:border-indigo-200 bg-white"
      }`}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center space-x-3">
          {getGatewayIcon(gateway.type)}
          <div>
            <CardTitle className="text-lg font-semibold text-gray-800">
              {gateway.title}
            </CardTitle>
            <CardDescription className="text-gray-600 text-xs">
              {gateway.description}
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge
            variant={gateway.status === "active" ? "default" : "secondary"}
            className={
              gateway.status === "active"
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-800"
            }
          >
            {gateway.status.charAt(0).toUpperCase() + gateway.status.slice(1)}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(gateway)}
            className={`border-indigo-300 text-indigo-600 hover:bg-indigo-50 ${
              isSelected ? "bg-indigo-100" : ""
            }`}
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <p className="text-sm font-medium text-gray-500">Type</p>
            <p className="text-sm text-gray-800 capitalize">{gateway.type}</p>
          </div>

          {gateway.charge_option && (
            <div>
              <p className="text-sm font-medium text-gray-500">Charge Option</p>
              <p className="text-sm text-gray-800">
                {getChargeOptionLabel(gateway.charge_option)}
              </p>
            </div>
          )}

          {gateway.percentage_value && (
            <div>
              <p className="text-sm font-medium text-gray-500">Percentage</p>
              <p className="text-sm text-gray-800">
                {gateway.percentage_value}%
              </p>
            </div>
          )}

          {gateway.fixed_amount && (
            <div>
              <p className="text-sm font-medium text-gray-500">Fixed Amount</p>
              <p className="text-sm text-gray-800">${gateway.fixed_amount}</p>
            </div>
          )}

          <div>
            <p className="text-sm font-medium text-gray-500">Last Updated</p>
            <p className="text-sm text-gray-800">
              {gateway?.updatedAt
                ? new Date(gateway.updatedAt).toLocaleDateString()
                : ""}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
