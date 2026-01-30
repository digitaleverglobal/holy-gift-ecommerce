import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function CartPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          Shopping Cart
        </h1>
        <p className="text-gray-600 mt-1">Review items in your cart</p>
      </div>

      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mb-6">
          <ShoppingCart className="w-12 h-12 text-emerald-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Your cart is empty
        </h3>
        <p className="text-gray-600 text-center mb-6 max-w-md">
          Looks like you haven't added any items to your cart yet. Start
          shopping to add items!
        </p>
        <Link href="/">
          <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md">
            Continue Shopping
          </Button>
        </Link>
      </div>
    </div>
  );
}
