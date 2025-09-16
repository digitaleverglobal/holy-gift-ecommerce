"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Settings, List, Loader2, AlertCircle } from "lucide-react";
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
import {
  CHARGE_OPTIONS,
  GATEWAY_TYPES,
  STATUS_CONFIG,
} from "../utils/gatewayUtils";
import Image from "next/image";

// Utility functions
const getGatewayIcon = (type: string) => {
  const config = GATEWAY_TYPES[type as keyof typeof GATEWAY_TYPES];
  if (!config) return <Settings className="h-5 w-5 text-gray-500" />;

  const IconComponent = config.icon;
  return <IconComponent className={`h-5 w-5 ${config.color}`} />;
};

const getChargeOptionLabel = (option: string) => {
  const chargeOption = CHARGE_OPTIONS.find((opt) => opt.value === option);
  return chargeOption?.label || "Not Set";
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return "N/A";
  try {
    return new Date(date).toLocaleDateString();
  } catch {
    return "Invalid Date";
  }
};

const capitalizeFirst = (str: string) => {
  return str.charAt(0).toUpperCase() + str.slice(1);
};

// Types
interface FormErrors {
  [key: string]: string;
}

interface GatewayEditFormProps {
  gateway: IPaymentGateway;
  onUpdate: (gateway: IPaymentGateway) => Promise<void>;
  existingGateways: IPaymentGateway[];
}

interface GatewayCardProps {
  gateway: IPaymentGateway;
  onEdit: (gateway: IPaymentGateway) => void;
  isSelected: boolean;
}

interface PaymentGatewayManagerProps {
  mockGateways: IPaymentGateway[];
}

// Components
function ErrorMessage({ message }: { message: string }) {
  return (
    <p className="text-sm text-destructive flex items-center gap-1">
      <AlertCircle className="h-3 w-3" />
      {message}
    </p>
  );
}

function LoadingSpinner({ className = "" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

function GatewayEditForm({
  gateway,
  onUpdate,
  existingGateways,
}: GatewayEditFormProps) {
  const [formData, setFormData] = useState<Partial<IPaymentGateway>>({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Initialize form data when gateway changes
  useEffect(() => {
    if (gateway) {
      setFormData({ ...gateway });
      setErrors({});
    }
  }, [gateway]);

  // Get unavailable charge options for validation
  const getUnavailableChargeOptions = useCallback(() => {
    if (gateway.type === "cod") return [];

    return existingGateways
      .filter((g) => g._id !== gateway._id && g.charge_option)
      .map((g) => g.charge_option!);
  }, [gateway._id, gateway.type, existingGateways]);

  const unavailableOptions = getUnavailableChargeOptions();

  // Handle form field changes
  const handleInputChange = useCallback(
    (field: string, value: any) => {
      setFormData((prev) => ({ ...prev, [field]: value }));

      // Clear error when user starts typing
      if (errors[field]) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }
    },
    [errors]
  );

  // Validate form using Zod schema
  const validateForm = useCallback(() => {
    try {
      UpdateGatewaySchema.parse(formData);
      setErrors({});
      return true;
    } catch (error: any) {
      const newErrors: FormErrors = {};
      error.errors?.forEach((err: any) => {
        if (err.path?.[0]) {
          newErrors[err.path[0]] = err.message;
        }
      });
      setErrors(newErrors);
      return false;
    }
  }, [formData]);

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    if (!validateForm()) {
      toast.error("Please fix the validation errors before submitting.");
      return;
    }

    setLoading(true);

    try {
      const updateData: IUpdateGatewayData = {
        type: formData.type!,
        status: formData.status,
        charge_option: formData.charge_option,
        title: formData.title,
        description: formData.description,
      };

      // Add type-specific credentials
      if (formData.type === "bkash") {
        Object.assign(updateData, {
          app_key: formData.app_key,
          app_secret: formData.app_secret,
          username: formData.username,
          password: formData.password,
        });
      } else if (formData.type === "sslcommerz") {
        Object.assign(updateData, {
          store_id: formData.store_id,
          store_password: formData.store_password,
        });
      }

      // Add charge-specific fields
      if (formData.charge_option === "percentage") {
        updateData.percentage_value = formData.percentage_value;
      } else if (formData.charge_option === "fixed_amount") {
        updateData.fixed_amount = formData.fixed_amount;
      }

      const result = await updatePaymentGateway(
        String(gateway._id),
        updateData
      );

      if (!result?.success) {
        throw new Error("Update operation failed");
      }

      toast.success("Gateway updated successfully");
      await onUpdate(result.data as IPaymentGateway);
    } catch (error: any) {
      console.error("Gateway update failed:", error);

      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update payment gateway. Please try again.";

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [formData, validateForm, gateway._id, onUpdate]);

  // Reset form to original values
  const handleReset = useCallback(() => {
    setFormData({ ...gateway });
    setErrors({});
  }, [gateway]);

  // Render credential fields based on gateway type
  const renderCredentialFields = useCallback(() => {
    const credentialConfigs = {
      bkash: [
        {
          key: "app_key",
          label: "App Key",
          type: "text",
          placeholder: "Enter bKash app key",
        },
        {
          key: "app_secret",
          label: "App Secret",
          type: "password",
          placeholder: "Enter bKash app secret",
        },
        {
          key: "username",
          label: "Username",
          type: "text",
          placeholder: "Enter bKash username",
        },
        {
          key: "password",
          label: "Password",
          type: "password",
          placeholder: "Enter bKash password",
        },
      ],
      sslcommerz: [
        {
          key: "store_id",
          label: "Store ID",
          type: "text",
          placeholder: "Enter SSLCommerz store ID",
        },
        {
          key: "store_password",
          label: "Store Password",
          type: "password",
          placeholder: "Enter SSLCommerz store password",
        },
      ],
    };

    const config =
      credentialConfigs[gateway.type as keyof typeof credentialConfigs];

    if (!config) {
      return (
        <div className="text-center py-8">
          <p className="text-gray-600">
            {gateway.type === "cod"
              ? "Cash on Delivery doesn't require any credentials."
              : "No credentials required for this gateway type."}
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {config.map(({ key, label, type, placeholder }) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              type={type}
              value={(formData[key as keyof typeof formData] as string) || ""}
              onChange={(e) => handleInputChange(key, e.target.value)}
              placeholder={placeholder}
              className="w-full"
            />
            {errors[key] && <ErrorMessage message={errors[key]} />}
          </div>
        ))}
      </div>
    );
  }, [gateway.type, formData, errors, handleInputChange]);

  // Render charge option fields
  const renderChargeOptionFields = useCallback(() => {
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
            {CHARGE_OPTIONS.map((option) => {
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
                      className={`flex items-center justify-between cursor-pointer ${
                        isUnavailable ? "text-gray-400 cursor-not-allowed" : ""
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
            <ErrorMessage message={errors.charge_option} />
          )}
        </div>

        {/* Conditional fields based on charge option */}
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
                  parseFloat(e.target.value)
                )
              }
              placeholder="Enter percentage (1-100)"
            />
            {errors.percentage_value && (
              <ErrorMessage message={errors.percentage_value} />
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
                handleInputChange("fixed_amount", parseFloat(e.target.value))
              }
              placeholder="Enter fixed amount"
            />
            {errors.fixed_amount && (
              <ErrorMessage message={errors.fixed_amount} />
            )}
          </div>
        )}
      </div>
    );
  }, [gateway.type, formData, errors, unavailableOptions, handleInputChange]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h3 className="text-xl font-semibold text-gray-800">
              Configure {gateway.title}
            </h3>
            <Badge
              variant={
                STATUS_CONFIG[gateway.status as keyof typeof STATUS_CONFIG]
                  ?.variant || "secondary"
              }
              className={
                STATUS_CONFIG[gateway.status as keyof typeof STATUS_CONFIG]
                  ?.className
              }
            >
              {capitalizeFirst(gateway.status)}
            </Badge>
          </div>
        </div>

        <p className="text-sm text-gray-600">
          Update the configuration for this payment gateway
        </p>
      </div>

      {/* Form Tabs */}
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-gray-100">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="credentials">Credentials</TabsTrigger>
          <TabsTrigger value="charges">Charge Options</TabsTrigger>
        </TabsList>

        {/* Basic Info Tab */}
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
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title || ""}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="Enter gateway title"
                  required
                />
                {errors.title && <ErrorMessage message={errors.title} />}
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
                  <ErrorMessage message={errors.description} />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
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
                {errors.status && <ErrorMessage message={errors.status} />}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Credentials Tab */}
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

        {/* Charge Options Tab */}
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

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button
          variant="outline"
          onClick={handleReset}
          disabled={loading}
          className="border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Reset
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={loading}
          className="bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading && <LoadingSpinner className="mr-2 h-4 w-4" />}
          Update Gateway
        </Button>
      </div>
    </div>
  );
}

function GatewayCard({ gateway, onEdit, isSelected }: GatewayCardProps) {
  const statusConfig =
    STATUS_CONFIG[gateway.status as keyof typeof STATUS_CONFIG];
  const StatusIcon = statusConfig?.icon || AlertCircle;
  const [error, setError] = useState(false);

  return (
    <Card
      className={`transition-all duration-200 hover:shadow-lg border-2 cursor-pointer ${
        isSelected
          ? "border-indigo-400 bg-indigo-50 shadow-md"
          : "border-gray-200 hover:border-indigo-200 bg-white"
      }`}
      onClick={() => onEdit(gateway)}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center space-x-2 flex-1 min-w-0">
          {/* {getGatewayIcon(gateway.type)} */}

          {!error ? (
            <div className="p-1 border bg-white">
              <Image
                src={`/${gateway.type}.png`}
                alt={`${gateway.type} logo`}
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
                onError={() => setError(true)}
              />
            </div>
          ) : (
            getGatewayIcon(gateway.type)
          )}
          <div className="min-w-0 flex-1">
            <CardTitle className="text-base font-semibold text-gray-800 truncate">
              {gateway.title}
            </CardTitle>
            <CardDescription className="text-gray-600 text-xs line-clamp-2">
              {gateway.description}
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center space-x-2 flex-shrink-0">
          <Badge
            variant={statusConfig?.variant || "secondary"}
            className={`${statusConfig?.className} flex items-center gap-1`}
          >
            <StatusIcon className="h-3 w-3" />
            {capitalizeFirst(gateway.status)}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(gateway);
            }}
            className={`border-indigo-300 text-indigo-600 hover:bg-indigo-50 transition-colors ${
              isSelected ? "bg-indigo-100" : ""
            }`}
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="font-medium text-gray-500 mb-1">Type</p>
            <p className="text-gray-800 capitalize">{gateway.type}</p>
          </div>

          {gateway.charge_option && (
            <div>
              <p className="font-medium text-gray-500 mb-1">Charge Option</p>
              <p className="text-gray-800">
                {getChargeOptionLabel(gateway.charge_option)}
              </p>
            </div>
          )}

          {gateway.percentage_value && (
            <div>
              <p className="font-medium text-gray-500 mb-1">Percentage</p>
              <p className="text-gray-800">{gateway.percentage_value}%</p>
            </div>
          )}

          {gateway.fixed_amount && (
            <div>
              <p className="font-medium text-gray-500 mb-1">Fixed Amount</p>
              <p className="text-gray-800">${gateway.fixed_amount}</p>
            </div>
          )}

          <div>
            <p className="font-medium text-gray-500 mb-1">Last Updated</p>
            <p className="text-gray-800">{formatDate(gateway.updatedAt)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i} className="animate-pulse border-gray-200">
          <CardHeader>
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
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

function EmptyState() {
  return (
    <Card className="border-gray-200">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-gray-400 mb-4" />
        <p className="text-gray-500 text-lg font-medium mb-2">
          No gateways found
        </p>
        <p className="text-gray-400 text-sm">
          Payment gateways will appear here once configured.
        </p>
      </CardContent>
    </Card>
  );
}

export default function PaymentGatewayManager({
  mockGateways,
}: PaymentGatewayManagerProps) {
  const [gateways, setGateways] = useState<IPaymentGateway[]>([]);
  const [selectedGateway, setSelectedGateway] =
    useState<IPaymentGateway | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize gateways
  useEffect(() => {
    const initializeGateways = async () => {
      try {
        // Simulate API call with timeout
        await new Promise((resolve) => setTimeout(resolve, 1000));

        setGateways(mockGateways);

        // Auto-select first gateway
        if (mockGateways.length > 0) {
          setSelectedGateway(mockGateways[0]);
        }
      } catch (error) {
        console.error("Failed to initialize gateways:", error);
        toast.error("Failed to load payment gateways");
      } finally {
        setLoading(false);
      }
    };

    initializeGateways();
  }, [mockGateways]);

  // Handle gateway selection
  const handleEditGateway = useCallback((gateway: IPaymentGateway) => {
    setSelectedGateway(gateway);
  }, []);

  // Handle gateway updates
  const handleUpdateGateway = useCallback(
    async (updatedGateway: IPaymentGateway) => {
      try {
        setGateways((prevGateways) =>
          prevGateways.map((gateway) =>
            gateway._id === updatedGateway._id ? updatedGateway : gateway
          )
        );

        // Update selected gateway if it's the one being updated
        setSelectedGateway((prevSelected) =>
          prevSelected?._id === updatedGateway._id
            ? updatedGateway
            : prevSelected
        );
      } catch (error: any) {
        console.error("Error in handleUpdateGateway:", error);
        toast.error("Failed to update gateway. Please try again.");
      }
    },
    []
  );

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <List className="h-6 w-6 text-indigo-600" />
        <h2 className="text-2xl font-semibold text-gray-800">
          Payment Gateways
        </h2>
        <Badge variant="outline" className="bg-indigo-50 text-indigo-700">
          {gateways.length} Total
        </Badge>
      </div>

      {gateways.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Gateway Cards Grid */}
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

          {/* Edit Form */}
          {selectedGateway && (
            <div className="mt-8 pt-8 border-t border-gray-200">
              <GatewayEditForm
                gateway={selectedGateway}
                onUpdate={handleUpdateGateway}
                existingGateways={gateways}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
