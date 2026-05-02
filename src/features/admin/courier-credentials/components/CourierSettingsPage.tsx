"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CourierConfigForm from "./CourierConfigForm";

const COURIERS = [
  { id: "pathao", name: "Pathao", color: "bg-green-500" },
  { id: "steadfast", name: "Steadfast", color: "bg-orange-500" },
  { id: "redx", name: "RedX", color: "bg-red-500" },
  { id: "paperfly", name: "Paperfly", color: "bg-blue-500" },
] as const;

export default function CourierSettingsPage() {
  const [activeTab, setActiveTab] = useState("pathao");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Courier Fraud Check Settings</h1>
        <p className="text-muted-foreground">
          Configure courier credentials for fraud detection. These credentials are used to check
          customer delivery history across multiple courier services.
        </p>
      </div>

      <Card className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            {COURIERS.map((courier) => (
              <TabsTrigger key={courier.id} value={courier.id}>
                {courier.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {COURIERS.map((courier) => (
            <TabsContent key={courier.id} value={courier.id} className="mt-6">
              <CourierConfigForm courier={courier.id} />
            </TabsContent>
          ))}
        </Tabs>
      </Card>
    </div>
  );
}
