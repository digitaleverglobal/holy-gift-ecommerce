import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";

import "../globals.css";

import AuthProvider from "@/context/AuthProvider";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Holy Gift",
  description: "Holy Gift - Your One-Stop Shop for All Your Needs",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default async function RootLayout({
  children,
}: Readonly<RootLayoutProps>) {
  return (
    <html lang="en">
      <body className={`${poppins.className} no-scrollbar antialiased`}>
        <AuthProvider>{children}</AuthProvider>

        <GlobalToaster />
      </body>
    </html>
  );
}
