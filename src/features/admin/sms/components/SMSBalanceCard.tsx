"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, MessageSquare, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface SMSBalance {
  status: string;
  mask: number;
  nonmask: number;
  voice: number;
  credits?: string; // For SMSQ provider
  balance?: string; // For REVE SMS provider
  creditLimit?: string; // For REVE SMS credit limit
  provider?: string; // To identify which provider
}

interface SMSBalanceError {
  status: string;
  message: string;
}

type SMSBalanceResponse = SMSBalance | SMSBalanceError;

export default function SMSBalanceCard() {
  const [balance, setBalance] = useState<SMSBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBalance = async (showRefreshingState = false) => {
    if (showRefreshingState) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetch("/api/admin/sms-balance", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch SMS balance");
      }

      if (data.success && data.data) {
        const balanceData = data.data as SMSBalanceResponse;

        if (balanceData.status === "success" && "mask" in balanceData) {
          setBalance(balanceData);
          setError(null);
        } else if (balanceData.status === "error" && "message" in balanceData) {
          setError(balanceData.message);
          setBalance(null);
        } else {
          setError("Invalid response format");
          setBalance(null);
        }
      } else {
        setError(data.message || "Failed to fetch balance");
        setBalance(null);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to fetch SMS balance";
      setError(errorMessage);
      setBalance(null);
      if (showRefreshingState) {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchBalance(true);
  };

  useEffect(() => {
    fetchBalance();
  }, []);

  const getBalanceColor = (balance: number) => {
    if (balance > 100) return "text-green-600";
    if (balance > 20) return "text-yellow-600";
    return "text-red-600";
  };

  const getBalanceBadgeVariant = (
    balance: number
  ): "default" | "secondary" | "destructive" => {
    if (balance > 100) return "default";
    if (balance > 20) return "secondary";
    return "destructive";
  };

  return (
    <Card className="w-full shadow-none border-none">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          SMS Balance
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2 text-muted-foreground">
              Loading balance...
            </span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-8 text-center">
            <div>
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
              <p className="text-red-600 font-medium mb-2">
                Failed to load balance
              </p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchBalance()}
              >
                Try Again
              </Button>
            </div>
          </div>
        ) : balance ? (
          <div className="space-y-4">
            {balance.provider === "SMSQ" ? (
              // SMSQ Provider Display
              <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-purple-50 border">
                  <div>
                    <p className="font-medium text-purple-800">SMS Credits</p>
                    <p className="text-sm text-purple-600">SMSQ Global</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-purple-800">
                      {balance.credits || "€0.00"}
                    </p>
                    <Badge variant="default">Available</Badge>
                  </div>
                </div>
              </div>
            ) : balance.provider === "REVE_SMS" ? (
              // REVE SMS Provider Display
              <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50 border">
                  <div>
                    <p className="font-medium text-orange-800">SMS Balance</p>
                    <p className="text-sm text-orange-600">REVE SMS</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-orange-800">
                      {balance.balance || "0"} BDT
                    </p>
                    <Badge variant="default">Available</Badge>
                  </div>
                </div>
                {balance.creditLimit && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border">
                    <div>
                      <p className="font-medium text-blue-800">Credit Limit</p>
                      <p className="text-sm text-blue-600">Available Credit</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-800">
                        {balance.creditLimit} BDT
                      </p>
                      <Badge variant="secondary">Credit</Badge>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // SMS in BD Provider Display
              <div className="grid grid-cols-1 gap-4">
                {/* Masking SMS Balance */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border">
                  <div>
                    <p className="font-medium text-blue-800">Masking SMS</p>
                    <p className="text-sm text-blue-600">Branded sender ID</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-2xl font-bold ${getBalanceColor(
                        balance.mask
                      )}`}
                    >
                      {balance.mask.toLocaleString()}
                    </p>
                    <Badge variant={getBalanceBadgeVariant(balance.mask)}>
                      {balance.mask > 100
                        ? "Good"
                        : balance.mask > 20
                        ? "Low"
                        : "Critical"}
                    </Badge>
                  </div>
                </div>

                {/* Non-Masking SMS Balance */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 border">
                  <div>
                    <p className="font-medium text-green-800">
                      Non-Masking SMS
                    </p>
                    <p className="text-sm text-green-600">Regular sender ID</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-2xl font-bold ${getBalanceColor(
                        balance.nonmask
                      )}`}
                    >
                      {balance.nonmask.toLocaleString()}
                    </p>
                    <Badge variant={getBalanceBadgeVariant(balance.nonmask)}>
                      {balance.nonmask > 100
                        ? "Good"
                        : balance.nonmask > 20
                        ? "Low"
                        : "Critical"}
                    </Badge>
                  </div>
                </div>

                {/* Voice SMS Balance */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-purple-50 border">
                  <div>
                    <p className="font-medium text-purple-800">Voice SMS</p>
                    <p className="text-sm text-purple-600">Voice messages</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-2xl font-bold ${getBalanceColor(
                        balance.voice
                      )}`}
                    >
                      {balance.voice.toLocaleString()}
                    </p>
                    <Badge variant={getBalanceBadgeVariant(balance.voice)}>
                      {balance.voice > 100
                        ? "Good"
                        : balance.voice > 20
                        ? "Low"
                        : "Critical"}
                    </Badge>
                  </div>
                </div>
              </div>
            )}

            {/* Total Balance Summary - Only for SMS in BD */}
            {balance.provider !== "SMSQ" && balance.provider !== "REVE_SMS" && (
              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-700">
                    Total SMS Balance
                  </span>
                  <span className="text-xl font-bold text-gray-900">
                    {(
                      balance.mask +
                      balance.nonmask +
                      balance.voice
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Last Updated */}
            <div className="text-xs text-muted-foreground text-center">
              Last updated: {new Date().toLocaleString()}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <p className="text-muted-foreground">No balance data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
