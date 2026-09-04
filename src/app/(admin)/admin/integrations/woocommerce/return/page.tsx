"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

function WooCommerceReturnContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Waiting for WooCommerce credentials…");
  const userId = searchParams.get("user_id");
  const approved = searchParams.get("success") === "1";

  useEffect(() => {
    if (!approved || !userId) {
      setStatus("WooCommerce authorization was denied or could not be identified.");
      return;
    }
    let stopped = false;
    let attempts = 0;
    const poll = async () => {
      attempts++;
      const response = await fetch(
        `/api/admin/connected-stores/woocommerce/connection-status?user_id=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );
      const body = await response.json();
      if (!stopped && response.ok) {
        const storeStatus = body.data?.store_status;
        setStatus(`Store status: ${storeStatus || body.data?.attempt_status}`);
        if (
          !["active", "auth_error", "sync_error"].includes(storeStatus) &&
          attempts < 150
        ) {
          setTimeout(poll, 2000);
        }
      } else if (!stopped && attempts < 150) {
        setTimeout(poll, 2000);
      }
    };
    void poll();
    return () => {
      stopped = true;
    };
  }, [approved, userId]);

  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">WooCommerce connection</h1>
      <p className="text-muted-foreground">{status}</p>
      <Button asChild>
        <Link href="/admin/settings/commerce">Open connected stores</Link>
      </Button>
    </div>
  );
}

export default function WooCommerceReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl p-8 text-muted-foreground">
          Checking WooCommerce connection…
        </div>
      }
    >
      <WooCommerceReturnContent />
    </Suspense>
  );
}
