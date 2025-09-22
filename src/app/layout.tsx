import type { Metadata } from "next";
import "./globals.css";
import { Inter } from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
import AuthProvider from "@/context/AuthProvider";
import { PermissionInitializer } from "@/components/PermissionInitializer";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Holy Gift",
  description: "Holy Gift - Your One-Stop Shop for All Your Needs",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} no-scrollbar antialiased`}>
        <AuthProvider>
          <PermissionInitializer />
          {children}
        </AuthProvider>

        <GlobalToaster />
      </body>
    </html>
  );
}
