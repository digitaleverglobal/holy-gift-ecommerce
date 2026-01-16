import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function OrdersPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          My Orders
        </h1>
        <p className="text-gray-600 mt-1">Track and manage your orders</p>
      </div>

      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mb-6">
          <Package className="w-12 h-12 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No orders yet
        </h3>
        <p className="text-gray-600 text-center mb-6 max-w-md">
          You haven't placed any orders yet. Browse our products and place your
          first order!
        </p>
        <Link href="/">
          <Button className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white shadow-md">
            Start Shopping
          </Button>
        </Link>
      </div>
    </div>
  );
}
