import type { Metadata } from "next";
import "../globals.css";
import Toaster from "@/components/ToastContainer/ToastContainer";
import AuthProvider from "@/context/AuthProvider";

import { Inter } from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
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
          {/* <Navbar /> */}
          <div className="container mx-auto ">{children}</div>
          {/* <Footer /> */}
        </AuthProvider>
        <GlobalToaster />
      </body>
    </html>
  );
}
