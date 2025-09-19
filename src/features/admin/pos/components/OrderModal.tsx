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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Phone, User, MapPin, Calculator, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CartItemType } from "../types/pos.types";
import { searchCustomerByPhone } from "../lib/api/customerService";
import { createPOSOrder, POSOrderData } from "../lib/api/orderService";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItemType[];
  posSessionId: string;
  onOrderCreated: () => void;
}

export function OrderModal({
  isOpen,
  onClose,
  cartItems,
  posSessionId,
  onOrderCreated,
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

    const totalDiscountAmount = (paymentData.totalDiscount || 0) * 100; // Convert to cents
    const subtotal = productTotal - totalDiscountAmount;
    const payableAmount = Math.max(0, subtotal);
    const amountPaidCents = (paymentData.amountPaid || 0) * 100; // Convert to cents
    const cashReturn = amountPaidCents - payableAmount;

    return {
      productTotal,
      subtotal,
      payableAmount,
      cashReturn,
    };
  };

  const totals = calculateTotals();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(price / 100);
  };

  // Search customer by phone
  const handlePhoneSearch = async (phone: string) => {
    setCustomerData((prev) => ({ ...prev, phone }));

    if (phone.length >= 11) {
      setIsSearching(true);
      try {
        const response = await searchCustomerByPhone(phone);
        if (response.data.found && response.data.customer) {
          const foundCustomer = response.data.customer;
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
          unit_price: item.variant.special_price || item.variant.regular_price,
          discount_percentage: item.discount,
        })),
        payment: {
          method: paymentData.method,
          amount_paid: paymentData.amountPaid * 100, // Convert to cents
          total_discount: paymentData.totalDiscount * 100, // Convert to cents
        },
        staff_note: staffNote.trim() || undefined,
      };

      const response = await createPOSOrder(orderData);

      if (response.success) {
        toast.success("Order created successfully!");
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Order Summary
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Customer Information */}
          <Card>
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
                  <Select
                    value={customerData.district}
                    onValueChange={(value) =>
                      setCustomerData((prev) => ({ ...prev, district: value }))
                    }
                    disabled={isProcessing}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select District" />
                    </SelectTrigger>
                    <SelectContent>
                      {districts.map((district) => (
                        <SelectItem key={district} value={district}>
                          {district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                <Label htmlFor="customer-note" className="text-sm font-medium">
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
            </CardContent>
          </Card>

          {/* Sales Man */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-2">
                <Label htmlFor="staff-note" className="text-sm font-medium">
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

          {/* Summary */}
          <Card>
            <CardContent className="p-4 space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Summary
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Product Total:</span>
                  <span className="font-medium">
                    {formatPrice(totals.productTotal)}
                  </span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discount" className="text-sm font-medium">
                    Discount:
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
                  />
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span>Subtotal:</span>
                  <span className="font-medium">
                    {formatPrice(totals.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-lg font-semibold">
                  <span>Payable Amount:</span>
                  <span className="text-teal-600">
                    {formatPrice(totals.payableAmount)}
                  </span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment" className="text-sm font-medium">
                    Customer Payment (Now)*:
                  </Label>
                  <Input
                    id="payment"
                    type="number"
                    placeholder="Customer Payment"
                    value={paymentData.amountPaid || ""}
                    onChange={(e) =>
                      setPaymentData((prev) => ({
                        ...prev,
                        amountPaid: parseFloat(e.target.value) || 0,
                      }))
                    }
                    min="0"
                    disabled={isProcessing}
                  />
                </div>

                <div className="flex justify-between text-lg">
                  <span>Cash Return to Customer:</span>
                  <span
                    className={`font-semibold ${
                      totals.cashReturn >= 0 ? "text-green-600" : "text-red-600"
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

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleOrderSubmit}
              className="flex-1 bg-teal-600 hover:bg-teal-700"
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
