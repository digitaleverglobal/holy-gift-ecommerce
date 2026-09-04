"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CheckCircle, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function OrderConfirmationCard({
  orderId,
  maskedPhone,
  language,
  onConfirmed,
}: {
  orderId: string;
  maskedPhone?: string;
  language: "bn" | "en";
  onConfirmed: () => void;
}) {
  const text = (bn: string, en: string) => (language === "bn" ? bn : en);
  const copy =
    language === "bn"
      ? {
          title: "এখনই অর্ডার কনফার্ম করুন",
          subtitle:
            "মোবাইলে পাঠানো OTP দিয়ে কনফার্ম করলে আপনার অর্ডারের কাজ দ্রুত শুরু হবে।",
          button: "অর্ডার কনফার্ম করুন",
          dialogTitle: "OTP কোড লিখুন",
          confirmedTitle: "অর্ডার কনফার্ম হয়েছে",
          confirmedDescription: "আপনার অর্ডারটি সফলভাবে কনফার্ম হয়েছে।",
          sentDescription: `${maskedPhone || "আপনার মোবাইল নম্বরে"} একটি ৬ সংখ্যার কোড পাঠানো হয়েছে।`,
          success: "আমরা শিগগিরই আপনার অর্ডারের কাজ শুরু করব।",
          verify: "যাচাই করে কনফার্ম করুন",
          resend: "OTP আবার পাঠান",
          resendIn: (seconds: number) => `${seconds} সেকেন্ড পর আবার পাঠান`,
        }
      : {
          title: "Confirm your order now",
          subtitle:
            "Confirm with the OTP sent to your mobile so we can start processing your order sooner.",
          button: "Confirm Order",
          dialogTitle: "Enter OTP Code",
          confirmedTitle: "Order Confirmed",
          confirmedDescription: "Your order has been confirmed successfully.",
          sentDescription: `A six-digit code was sent to ${maskedPhone || "your mobile number"}.`,
          success: "We will start processing your order shortly.",
          verify: "Verify and Confirm",
          resend: "Resend OTP",
          resendIn: (seconds: number) => `Resend in ${seconds}s`,
        };
  const [open, setOpen] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(
      () => setCooldown((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [cooldown]);

  async function sendCode() {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/orders/${orderId}/confirmation/request-otp`,
        { method: "POST" },
      );
      const json = await response.json();
      if (!response.ok || !json.success) {
        if (json.retryAfter) setCooldown(json.retryAfter);
        throw new Error(
          json.message ||
            text(
              "ভেরিফিকেশন কোড পাঠানো যায়নি",
              "Could not send verification code",
            ),
        );
      }
      setSent(true);
      setCooldown(json.data.resendAfter);
      toast.success(
        text("ভেরিফিকেশন কোড পাঠানো হয়েছে", "Verification code sent"),
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : text(
              "ভেরিফিকেশন কোড পাঠানো যায়নি",
              "Could not send verification code",
            ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/orders/${orderId}/confirmation/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ otp }),
        },
      );
      const json = await response.json();
      if (!response.ok || !json.success)
        throw new Error(
          json.message ||
            text("OTP যাচাই করা যায়নি", "OTP verification failed"),
        );
      setConfirmed(true);
      onConfirmed();
      toast.success(
        text("অর্ডার সফলভাবে কনফার্ম হয়েছে", "Order confirmed successfully"),
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : text("OTP যাচাই করা যায়নি", "OTP verification failed"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card className="mb-6 border-emerald-200 bg-emerald-50/70">
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-emerald-950">
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                {copy.title}
              </h2>
              <p className="mt-1 text-sm text-gray-700">{copy.subtitle}</p>
            </div>
            <Button
              className="w-full shrink-0 bg-emerald-600 font-semibold text-white hover:bg-emerald-700 sm:w-auto"
              onClick={() => {
                setOpen(true);
                if (!sent) void sendCode();
              }}
            >
              {copy.button}
            </Button>
          </div>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmed ? copy.confirmedTitle : copy.dialogTitle}
            </DialogTitle>
            <DialogDescription>
              {confirmed ? copy.confirmedDescription : copy.sentDescription}
            </DialogDescription>
          </DialogHeader>
          {confirmed ? (
            <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle className="h-6 w-6" />
              {copy.success}
            </div>
          ) : (
            <div className="space-y-4">
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, ""))
                }
                className="text-center text-2xl tracking-[0.5em]"
                aria-label={text("ভেরিফিকেশন কোড", "Verification code")}
              />
              <Button
                className="w-full"
                disabled={busy || otp.length !== 6}
                onClick={verify}
              >
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {copy.verify}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                disabled={busy || cooldown > 0}
                onClick={sendCode}
              >
                {cooldown > 0 ? copy.resendIn(cooldown) : copy.resend}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
