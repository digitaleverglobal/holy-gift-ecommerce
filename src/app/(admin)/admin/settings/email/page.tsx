import { Metadata } from "next";
import EmailSettingsPage from "@/features/admin/smtp/components/EmailSettingsPage";

export const metadata: Metadata = {
  title: "Email Settings | Admin Dashboard",
  description: "Configure email and SMTP settings",
};

export default function Page() {
  return <EmailSettingsPage />;
}
