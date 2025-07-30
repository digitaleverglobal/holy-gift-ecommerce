// app/admin/layout.tsx
import React from "react";
import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <nav className="p-4 bg-gray-800 text-white">
        <ul className="flex space-x-4">
          <li>
            <Link href="/admin/dashboard">Dashboard</Link>
          </li>
          <li>
            <Link href="/admin/orders">Orders</Link>
          </li>
        </ul>
      </nav>
      <main className="p-4 bg-gray-100 min-h-screen">{children}</main>
    </div>
  );
}
