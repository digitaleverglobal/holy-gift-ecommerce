"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { DollarSign, Play, Loader2, Wallet2, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  startPOSSession,
  CreatePOSSessionData,
} from "../lib/api/posSessionService";
import { useRouter } from "next/navigation";

interface POSSessionStartProps {
  onSessionStarted: (session: any) => void;
}

export function POSSessionStart({ onSessionStarted }: POSSessionStartProps) {
  const [openingCash, setOpeningCash] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const handleStartSession = async () => {
    if (!openingCash || parseFloat(openingCash) < 0) {
      toast.error("Please enter a valid opening cash amount");
      return;
    }

    setIsLoading(true);
    try {
      const sessionData: CreatePOSSessionData = {
        opening_cash: parseFloat(openingCash),
        notes: notes.trim() || undefined,
      };

      const response = await startPOSSession(sessionData);

      if (response.success) {
        // toast.success("POS session started successfully!");
        router.refresh();
        onSessionStarted(response.data);
      }
    } catch (error: any) {
      console.error("Error starting POS session:", error);
      toast.error(error.message || "Failed to start POS session");
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: string) => {
    const numValue = parseFloat(value) || 0;
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(numValue);
  };

  return (
    <div className=" flex items-center justify-center  p-4 ">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center gap-0">
          <div className="mx-auto mb-4 h-12 w-12 bg-teal-100 rounded-full flex items-center justify-center">
            <Wallet2 className="h-6 w-6 text-teal-600" />
          </div>
          <CardTitle className="text-xl font-semibold text-gray-900">
            Start POS Session
          </CardTitle>
          <CardDescription className="text-xs">
            Enter your opening cash amount to begin a new POS session
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label
              htmlFor="opening-cash"
              className="text-sm font-medium text-gray-700"
            >
              Opening Cash Amount *
            </Label>
            <div className="relative">
              <Wallet className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                id="opening-cash"
                type="number"
                placeholder="0.00"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="pl-10 text-right"
                min="0"
                step="0.01"
                disabled={isLoading}
              />
            </div>
            {openingCash && (
              <p className="text-sm text-gray-600">
                Amount: {formatCurrency(openingCash)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="notes"
              className="text-sm font-medium text-gray-700"
            >
              Notes (Optional)
            </Label>
            <Textarea
              id="notes"
              placeholder="Enter any notes for this session..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[60px]"
              disabled={isLoading}
            />
          </div>

          <Button
            onClick={handleStartSession}
            disabled={!openingCash || isLoading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white"
            size="lg"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Starting Session..." : "Start POS Session"}
          </Button>

          <div className="text-center">
            <p className="text-xs text-gray-500">
              Make sure to count your cash carefully before starting the session
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
