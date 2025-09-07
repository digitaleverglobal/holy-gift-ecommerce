import type { Metadata } from "next";
import "../globals.css";
import AuthProvider from "@/context/AuthProvider";

import { Inter, Poppins } from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], // choose weights you need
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
      <body className={`${poppins.className} no-scrollbar antialiased`}>
        <AuthProvider>
          {/* <Navbar /> */}
          <div className=" mx-auto ">{children}</div>
          {/* <Footer /> */}
        </AuthProvider>
        <GlobalToaster />
      </body>
    </html>
  );
}
