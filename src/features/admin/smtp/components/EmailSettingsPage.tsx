"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import dynamic from "next/dynamic";

// Dynamic imports with absolute paths
const SMTPConfigForm = dynamic(
  () => import("@/features/admin/smtp/components/SMTPConfigForm"),
  {
    loading: () => <div>Loading SMTP configuration...</div>,
  }
);

const EmailOptionsForm = dynamic(
  () => import("@/features/admin/smtp/components/EmailOptionsForm"),
  {
    loading: () => <div>Loading email options...</div>,
  }
);

export default function EmailSettingsPage() {
  const [activeTab, setActiveTab] = useState("smtp");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Email Settings</h1>
        <p className="text-muted-foreground">
          Configure your email and SMTP settings for notifications and automated
          emails.
        </p>
      </div>

      <Card className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="smtp">SMTP Configuration</TabsTrigger>
            <TabsTrigger value="email-options">Email Options</TabsTrigger>
          </TabsList>

          <TabsContent value="smtp" className="mt-6">
            <SMTPConfigForm />
          </TabsContent>

          <TabsContent value="email-options" className="mt-6">
            <EmailOptionsForm />
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
