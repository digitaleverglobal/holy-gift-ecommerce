"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Phone,
  User,
  MapPin,
  Calculator,
  Loader2,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { CartItemType } from "../types/pos.types";
import { searchCustomerByPhone } from "../lib/api/customerService";
import { createPOSOrder, POSOrderData } from "../lib/api/orderService";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import { IInvoiceSettings } from "../../invoice/types/invoice.types";
import { printInvoice } from "../../invoice/lib/printInvoice";
import { IPrintInvoiceData } from "../../invoice/lib/invoiceUtils";
import { useRouter } from "next/navigation";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItemType[];
  posSessionId: string;
  onOrderCreated: () => void;
  invoiceSettings: IInvoiceSettings;
}

export function OrderModal({
  isOpen,
  onClose,
  cartItems,
  posSessionId,
  onOrderCreated,
  invoiceSettings,
}: OrderModalProps) {
  const [customer, setCustomer] = useState<ICustomerDoc | null>(null);
  const [customerData, setCustomerData] = useState({
    phone: "",
    name: "",
    district: "",
    address: "",
    notes: "",
  });
  const [paymentData, setPaymentData] = useState({
    method: "cod",
    amountPaid: 0,
    totalDiscount: 0,
  });
  const [staffNote, setStaffNote] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [openDistrictPopover, setOpenDistrictPopover] = useState(false);
  const router = useRouter();
  // Bangladesh districts
  const districts = [
    "Dhaka",
    "Chittagong",
    "Rajshahi",
    "Sylhet",
    "Barisal",
    "Khulna",
    "Rangpur",
    "Mymensingh",
    "Comilla",
    "Feni",
    "Brahmanbaria",
    "Rangamati",
    "Noakhali",
    "Chandpur",
    "Lakshmipur",
    "Chattogram",
    "Coxs Bazar",
    "Bandarban",
    "Khagrachhari",
    "Bogura",
    "Joypurhat",
    "Naogaon",
    "Natore",
    "Nawabganj",
    "Pabna",
    "Sirajganj",
    "Dinajpur",
    "Gaibandha",
    "Kurigram",
    "Lalmonirhat",
    "Nilphamari",
    "Panchagarh",
    "Thakurgaon",
    "Habiganj",
    "Moulvibazar",
    "Sunamganj",
    "Narsingdi",
    "Gazipur",
    "Shariatpur",
    "Narayanganj",
    "Tangail",
    "Kishoreganj",
    "Manikganj",
    "Munshiganj",
    "Faridpur",
    "Gopalganj",
    "Madaripur",
    "Rajbari",
    "Jhalokati",
    "Patuakhali",
    "Pirojpur",
    "Barguna",
    "Bagerhat",
    "Chuadanga",
    "Jessore",
    "Jhenaidah",
    "Kushtia",
    "Magura",
    "Meherpur",
    "Narail",
    "Satkhira",
    "Jamalpur",
    "Netrokona",
    "Sherpur",
  ];

  // Calculate totals
  const calculateTotals = () => {
    const productTotal = cartItems.reduce((total, item) => {
      const price = item.variant.special_price || item.variant.regular_price;
      const baseSubtotal = price * item.quantity;
      const discountAmount = (baseSubtotal * item.discount) / 100;
      return total + (baseSubtotal - discountAmount);
    }, 0);

    const totalDiscountAmount = paymentData.totalDiscount || 0; // Direct money value
    const subtotal = productTotal - totalDiscountAmount;
    const payableAmount = Math.max(0, subtotal);
    const amountPaid = paymentData.amountPaid || 0; // Direct money value
    const cashReturn = amountPaid - payableAmount;

    return {
      productTotal: parseFloat(productTotal.toFixed(2)),
      subtotal: parseFloat(subtotal.toFixed(2)),
      payableAmount: parseFloat(payableAmount.toFixed(2)),
      cashReturn: parseFloat(cashReturn.toFixed(2)),
    };
  };

  const totals = calculateTotals();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  };

  // Search customer by phone
  const handlePhoneSearch = async (phone: string) => {
    setCustomerData((prev) => ({ ...prev, phone }));

    if (phone.length >= 11) {
      setIsSearching(true);
      try {
        const response = await searchCustomerByPhone(phone);

        // Ensure customers is an array of ICustomerDoc
        const customers: any[] = Array.isArray(response.data.customers)
          ? response.data.customers
          : [];
        if (customers.length > 0) {
          const foundCustomer = customers[0].customer_info;
          setCustomer(foundCustomer);
          setCustomerData({
            phone: foundCustomer.phone,
            name: foundCustomer.name,
            district: foundCustomer.district,
            address: foundCustomer.address,
            notes: foundCustomer.notes || "",
          });
          toast.success("Customer found!");
        } else {
          setCustomer(null);
          setCustomerData((prev) => ({
            ...prev,
            name: "",
            district: "",
            address: "",
            notes: "",
          }));
        }
      } catch (error: any) {
        console.error("Error searching customer:", error);
        toast.error("Failed to search customer");
      } finally {
        setIsSearching(false);
      }
    }
  };

  // Handle order submission
  const handleOrderSubmit = async () => {
    // Validation
    if (!customerData.phone || customerData.phone.length < 11) {
      toast.error("Please enter a valid phone number");
      return;
    }
    if (!customerData.name.trim()) {
      toast.error("Please enter customer name");
      return;
    }
    if (!customerData.district) {
      toast.error("Please select district");
      return;
    }
    if (!customerData.address.trim()) {
      toast.error("Please enter address");
      return;
    }
    if (paymentData.amountPaid < 0) {
      toast.error("Payment amount cannot be negative");
      return;
    }

    setIsProcessing(true);
    try {
      const orderData: POSOrderData = {
        pos_session_id: posSessionId,
        customer: {
          name: customerData.name.trim(),
          phone: customerData.phone,
          district: customerData.district,
          address: customerData.address.trim(),
          notes: customerData.notes.trim() || undefined,
        },
        items: cartItems.map((item) => ({
          product_variant_id: item.variant._id,
          quantity: item.quantity,
          unit_price: parseFloat(
            (item.variant.special_price || item.variant.regular_price).toFixed(
              2
            )
          ),
          discount_percentage: item.discount,
        })),
        payment: {
          method: paymentData.method,
          amount_paid: parseFloat((paymentData.amountPaid || 0).toFixed(2)), // Direct money value
          total_discount: parseFloat(
            (paymentData.totalDiscount || 0).toFixed(2)
          ), // Direct money value
        },
        staff_note: staffNote.trim() || undefined,
      };

      const response = await createPOSOrder(orderData);

      if (response.success) {
        // toast.success("Order created successfully!");
        router.refresh();
        // Prepare invoice data for printing
        const invoiceData: IPrintInvoiceData = {
          orderNumber: response.data.order.invoice_id || "N/A",
          invoiceNumber: response.data.order.invoice_id || "N/A",
          orderDate: response.data.order.createdAt
            ? typeof response.data.order.createdAt === "string"
              ? response.data.order.createdAt
              : response.data.order.createdAt.toISOString()
            : new Date().toISOString(),
          customer: {
            name: customerData.name.trim(),
            phone: customerData.phone,
            email: customerData.notes.includes("@")
              ? customerData.notes
              : undefined,
            address: customerData.address.trim(),
            district: customerData.district,
            thana: undefined, // POS doesn't currently collect thana
          },
          items: cartItems.map((item) => ({
            name: item.variant.product_id?.title || "Product",
            sku: item.variant.SKU || "N/A",
            quantity: item.quantity,
            unitPrice: parseFloat(
              (
                item.variant.special_price || item.variant.regular_price
              ).toFixed(2)
            ),
            total: parseFloat(
              (
                (item.variant.special_price || item.variant.regular_price) *
                item.quantity *
                (1 - item.discount / 100)
              ).toFixed(2)
            ),
          })),
          subtotal: totals.productTotal,
          shippingCharge: 0, // POS orders typically don't have shipping
          discount: paymentData.totalDiscount || 0,
          total: totals.payableAmount,
          paymentMethod:
            paymentData.method === "cod"
              ? "Cash on Delivery"
              : paymentData.method.toUpperCase(),
          paymentStatus:
            paymentData.amountPaid >= totals.payableAmount ? "Paid" : "Partial",
          paid: paymentData.amountPaid || 0,
          orderNote: customerData.notes.trim() || undefined,
          staffNote: staffNote.trim() || undefined,
          courierName: "POS Sale",
        };

        // Print the invoice with POS feature
        try {
          // Add small delay to ensure DOM is ready
          setTimeout(() => {
            printInvoice(invoiceData, invoiceSettings, "pos");
          }, 100);
          toast.success("Order created and invoice sent to printer!");
        } catch (printError) {
          console.error("Print error:", printError);
          toast.success(
            "Order created successfully! (Print failed - please try manual print)"
          );
        }

        onOrderCreated();
        onClose();
        resetForm();
      }
    } catch (error: any) {
      console.error("Error creating order:", error);
      toast.error(error.message || "Failed to create order");
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setCustomer(null);
    setCustomerData({
      phone: "",
      name: "",
      district: "",
      address: "",
      notes: "",
    });
    setPaymentData({
      method: "cash",
      amountPaid: 0,
      totalDiscount: 0,
    });
    setStaffNote("");
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="min-w-3/4 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Order Summary
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Customer Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="py-2 col-span-1">
              <CardContent className="p-4 space-y-4">
                <h3 className="font-medium text-gray-900">
                  Customer Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium">
                      Mobile Number* (Guest)
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="01XXXXXXXXX"
                        value={customerData.phone}
                        onChange={(e) => handlePhoneSearch(e.target.value)}
                        className="pl-10"
                        disabled={isProcessing}
                      />
                      {isSearching && (
                        <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                      )}
                    </div>
                    {customer && (
                      <p className="text-xs text-green-600">
                        ✓ Existing customer found
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium">
                      Name*
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="name"
                        placeholder="Customer Name"
                        value={customerData.name}
                        onChange={(e) =>
                          setCustomerData((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        className="pl-10"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="district" className="text-sm font-medium">
                      District*
                    </Label>
                    <Popover
                      open={openDistrictPopover}
                      onOpenChange={setOpenDistrictPopover}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openDistrictPopover}
                          className="w-full justify-between"
                          disabled={isProcessing}
                        >
                          {customerData.district || "Select District"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0 max-h-[300px]">
                        <Command>
                          <CommandInput placeholder="Search district..." />
                          <CommandList className="max-h-[250px] overflow-y-auto">
                            <CommandEmpty>No district found.</CommandEmpty>
                            <CommandGroup>
                              {districts.map((district) => (
                                <CommandItem
                                  key={district}
                                  value={district}
                                  onSelect={(currentValue) => {
                                    setCustomerData((prev) => ({
                                      ...prev,
                                      district: currentValue,
                                    }));
                                    setOpenDistrictPopover(false);
                                  }}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${
                                      customerData.district === district
                                        ? "opacity-100"
                                        : "opacity-0"
                                    }`}
                                  />
                                  {district}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-sm font-medium">
                      Address*
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Textarea
                        id="address"
                        placeholder="Full Address"
                        value={customerData.address}
                        onChange={(e) =>
                          setCustomerData((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                        className="pl-10 min-h-[60px]"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="customer-note"
                    className="text-sm font-medium"
                  >
                    Note
                  </Label>
                  <Textarea
                    id="customer-note"
                    placeholder="Customer note..."
                    value={customerData.notes}
                    onChange={(e) =>
                      setCustomerData((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    disabled={isProcessing}
                  />
                </div>
                {/* Sales Man */}
                <Card className="py-2">
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="staff-note"
                        className="text-sm font-medium"
                      >
                        Sales Man Note
                      </Label>
                      <Textarea
                        id="staff-note"
                        placeholder="Staff note..."
                        value={staffNote}
                        onChange={(e) => setStaffNote(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>

            {/* Summary */}
            <Card className="py-2 col-span-1">
              <CardContent className="p-4 space-y-4 text-md">
                <h3 className="font-medium text-gray-900 flex items-center gap-2">
                  <Calculator className="h-4 w-4" />
                  Order Summary
                </h3>

                <div className="space-y-3">
                  {/* Product-wise breakdown */}
                  <div className="space-y-2 border-b pb-3">
                    <h4 className="text-sm font-medium text-gray-700">
                      Items Breakdown:
                    </h4>
                    {cartItems.map((item, index) => {
                      const price =
                        item.variant.special_price ||
                        item.variant.regular_price;
                      const baseSubtotal = price * item.quantity;
                      const itemDiscountAmount =
                        (baseSubtotal * item.discount) / 100;
                      const itemTotal = baseSubtotal - itemDiscountAmount;

                      return (
                        <div
                          key={index}
                          className="text-xs space-y-1 bg-gray-50 p-2 rounded"
                        >
                          <div className="font-medium truncate">
                            {item.variant.product_id.title}
                          </div>
                          <div className="flex justify-between">
                            <span>
                              {formatPrice(price)} × {item.quantity}
                            </span>
                            <span>{formatPrice(baseSubtotal)}</span>
                          </div>
                          {item.discount > 0 && (
                            <div className="flex justify-between text-red-600">
                              <span>Discount ({item.discount}%)</span>
                              <span>-{formatPrice(itemDiscountAmount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between font-medium border-t pt-1">
                            <span>Item Total:</span>
                            <span>{formatPrice(itemTotal)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between font-medium text-lg border-t pt-2">
                    <span>Total Amount:</span>
                    <span className="text-teal-600">
                      {formatPrice(totals.productTotal)}
                    </span>
                  </div>

                  {/* <div className="space-y-2 flex justify-between items-center">
                    <Label htmlFor="discount" className="text-md font-medium">
                      Additional Discount(৳):
                    </Label>
                    <Input
                      id="discount"
                      type="number"
                      placeholder="0"
                      value={paymentData.totalDiscount || ""}
                      onChange={(e) =>
                        setPaymentData((prev) => ({
                          ...prev,
                          totalDiscount: parseFloat(e.target.value) || 0,
                        }))
                      }
                      min="0"
                      disabled={isProcessing}
                      className="w-24 text-right"
                    />
                  </div> */}

                  <div className="flex justify-between border-t pt-2">
                    <span>Final Subtotal:</span>
                    <span className="font-medium">
                      {formatPrice(totals.subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-base font-medium">
                    <span>Payable Amount:</span>
                    <span className="text-teal-600">
                      {formatPrice(totals.payableAmount)}
                    </span>
                  </div>

                  <div className="space-y-2 flex justify-between items-center">
                    <Label htmlFor="payment" className="text-sm font-medium">
                      Customer Payment (Now)*:
                    </Label>
                    <Input
                      id="payment"
                      type="number"
                      placeholder="0"
                      value={paymentData.amountPaid || ""}
                      onChange={(e) =>
                        setPaymentData((prev) => ({
                          ...prev,
                          amountPaid: parseFloat(e.target.value) || 0,
                        }))
                      }
                      min="0"
                      disabled={isProcessing}
                      className="w-24 text-right"
                    />
                  </div>

                  <div className="flex justify-between text-md">
                    <span>Cash Return to Customer:</span>
                    <span
                      className={`font-semibold ${
                        totals.cashReturn >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {totals.cashReturn >= 0
                        ? formatPrice(totals.cashReturn)
                        : `${formatPrice(Math.abs(totals.cashReturn))} (Due)`}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Action Buttons */}
          <div className="flex gap-3 pt-2 justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              className="w-fit"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleOrderSubmit}
              className=" bg-teal-600 hover:bg-teal-700 w-fit"
              disabled={isProcessing || cartItems.length === 0}
            >
              {isProcessing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isProcessing ? "Processing..." : "Order"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
