"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CalculationGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CalculationGuideModal({
  open,
  onOpenChange,
}: CalculationGuideModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agent Incentive System - Complete Guide</DialogTitle>
          <DialogDescription>
            Understanding how CS and TS agent incentives are calculated with
            real-world examples
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 text-sm">
          {/* Complete Example Section */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-3 text-indigo-900">
              📋 Complete Monthly Example: Kamal Ahmed
            </h3>

            <div className="space-y-4">
              {/* Agent Profile */}
              <div className="bg-white rounded-lg p-3 border border-indigo-100">
                <h4 className="font-semibold text-sm mb-2 text-indigo-800">
                  👤 Agent Profile
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <strong>Name:</strong> Kamal Ahmed
                  </div>
                  <div>
                    <strong>Month:</strong> January 2026
                  </div>
                  <div>
                    <strong>Basic Salary:</strong> ৳20,000
                  </div>
                  <div>
                    <strong>Total Days:</strong> 31 days
                  </div>
                </div>
              </div>

              {/* Role Timeline */}
              <div className="bg-white rounded-lg p-3 border border-indigo-100">
                <h4 className="font-semibold text-sm mb-2 text-indigo-800">
                  📅 Role Timeline (January 2026)
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded font-medium">
                      Jan 1-10
                    </span>
                    <span>TS Agent (Tele Sales) - 10 days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-medium">
                      Jan 11-20
                    </span>
                    <span>No Role (Inactive) - 10 days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded font-medium">
                      Jan 21-31
                    </span>
                    <span>CS Agent (Customer Service) - 11 days</span>
                  </div>
                </div>
              </div>

              {/* Orders Summary */}
              <div className="bg-white rounded-lg p-3 border border-indigo-100">
                <h4 className="font-semibold text-sm mb-2 text-indigo-800">
                  📦 Orders in January
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="bg-purple-50 p-2 rounded border border-purple-200">
                    <div className="font-semibold text-purple-700 mb-1">
                      Jan 1-10 (TS Period): 50 orders
                    </div>
                    <div className="ml-3 space-y-0.5">
                      <div>• 45 confirmed (total: ৳92,000)</div>
                      <div>• 5 returned</div>
                      <div>• Shipping: ৳100/order</div>
                    </div>
                  </div>
                  <div className="bg-gray-50 p-2 rounded border border-gray-200">
                    <div className="font-semibold text-gray-600 mb-1">
                      Jan 11-20 (No Role): 30 orders
                    </div>
                    <div className="ml-3 text-gray-500">
                      • These will NOT be counted ❌
                    </div>
                  </div>
                  <div className="bg-blue-50 p-2 rounded border border-blue-200">
                    <div className="font-semibold text-blue-700 mb-1">
                      Jan 21-31 (CS Period): 50 orders
                    </div>
                    <div className="ml-3 space-y-0.5">
                      <div>• 40 confirmed (total: ৳64,000)</div>
                      <div>• 10 returned</div>
                      <div>• Shipping: ৳100/order</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* TS Calculation Section */}
          <div className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
            <h3 className="font-bold text-base mb-3 text-purple-900">
              💼 TS Calculation (Jan 1-10)
            </h3>

            <div className="space-y-3">
              <div className="bg-white rounded p-3 border border-purple-100">
                <div className="font-semibold text-sm mb-2">
                  ⚙️ TS Configuration
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <div>• Target Sales: ৳50,000</div>
                  <div>• Incentive: 5% (percentage)</div>
                  <div>• Return Limit: 10%</div>
                  <div>• Penalty: ৳100/return</div>
                  <div>• Shipping Deduction: ৳50/return</div>
                </div>
              </div>

              <div className="bg-white rounded p-3 border border-purple-100 space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1">
                  <span>1️⃣ Total Confirmed Orders</span>
                  <strong>45</strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>2️⃣ Revenue (excl. shipping)</span>
                  <strong>
                    ৳87,500
                    <span className="text-gray-500 text-xs ml-1">
                      (৳92,000 - ৳4,500)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>3️⃣ Extra Sales</span>
                  <strong>
                    ৳37,500
                    <span className="text-gray-500 text-xs ml-1">
                      (৳87,500 - ৳50,000)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-green-700">
                  <span>4️⃣ Incentive (5%)</span>
                  <strong>
                    +৳1,875
                    <span className="text-gray-500 text-xs ml-1">
                      (৳37,500 × 5%)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>5️⃣ Return %</span>
                  <strong>
                    11.11%
                    <span className="text-gray-500 text-xs ml-1">
                      (5/45 × 100)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>6️⃣ Excess Return % (above 10% limit)</span>
                  <strong>
                    1.11%
                    <span className="text-gray-500 text-xs ml-1">
                      (11.11% - 10%)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>7️⃣ Excess Return Orders</span>
                  <strong>
                    1
                    <span className="text-gray-500 text-xs ml-1">
                      ⌈(1.11% / 100) × 45⌉
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-red-700">
                  <span>8️⃣ Shipping Deduction</span>
                  <strong>
                    -৳50
                    <span className="text-gray-500 text-xs ml-1">
                      (1 excess order × ৳50)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-red-700">
                  <span>9️⃣ Penalty</span>
                  <strong>
                    -৳100
                    <span className="text-gray-500 text-xs ml-1">
                      (1 excess order × ৳100)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between pt-2 text-base font-bold text-purple-700 bg-purple-50 p-2 rounded">
                  <span>Net TS Incentive</span>
                  <span>৳1,725</span>
                </div>
              </div>
            </div>
          </div>

          {/* CS Calculation Section */}
          <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
            <h3 className="font-bold text-base mb-3 text-blue-900">
              💼 CS Calculation (Jan 21-31)
            </h3>

            <div className="space-y-3">
              <div className="bg-white rounded p-3 border border-blue-100">
                <div className="font-semibold text-sm mb-2">
                  ⚙️ CS Configuration
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <div>• Target Sales: ৳40,000</div>
                  <div>• Incentive: 3% (percentage)</div>
                  <div>• Return Limit: 15%</div>
                  <div>• Penalty: ৳80/return</div>
                  <div>• Shipping Deduction: ৳40/return</div>
                </div>
              </div>

              <div className="bg-white rounded p-3 border border-blue-100 space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1">
                  <span>1️⃣ Total Confirmed Orders</span>
                  <strong>40</strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>2️⃣ Revenue (excl. shipping)</span>
                  <strong>
                    ৳60,000
                    <span className="text-gray-500 text-xs ml-1">
                      (৳64,000 - ৳4,000)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>3️⃣ Extra Sales</span>
                  <strong>
                    ৳20,000
                    <span className="text-gray-500 text-xs ml-1">
                      (৳60,000 - ৳40,000)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-green-700">
                  <span>4️⃣ Incentive (3%)</span>
                  <strong>
                    +৳600
                    <span className="text-gray-500 text-xs ml-1">
                      (৳20,000 × 3%)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>5️⃣ Return %</span>
                  <strong>
                    25%
                    <span className="text-gray-500 text-xs ml-1">
                      (10/40 × 100)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>6️⃣ Excess Return % (above 15% limit)</span>
                  <strong>
                    10%
                    <span className="text-gray-500 text-xs ml-1">
                      (25% - 15%)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>7️⃣ Excess Return Orders</span>
                  <strong>
                    4
                    <span className="text-gray-500 text-xs ml-1">
                      ⌈(10% / 100) × 40⌉
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-red-700">
                  <span>8️⃣ Shipping Deduction</span>
                  <strong>
                    -৳160
                    <span className="text-gray-500 text-xs ml-1">
                      (4 excess orders × ৳40)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between border-b pb-1 text-red-700">
                  <span>9️⃣ Penalty</span>
                  <strong>
                    -৳320
                    <span className="text-gray-500 text-xs ml-1">
                      (4 excess orders × ৳80)
                    </span>
                  </strong>
                </div>
                <div className="flex justify-between pt-2 text-base font-bold text-green-700 bg-green-50 p-2 rounded">
                  <span>Net CS Incentive</span>
                  <span>৳120</span>
                </div>
                <div className="text-xs text-gray-600 italic">
                  * With excess-based deduction: only orders beyond the limit
                  are penalized
                </div>
              </div>
            </div>
          </div>

          {/* Final Report */}
          <div className="bg-gradient-to-r from-emerald-50 to-green-50 border-3 border-emerald-300 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-3 text-emerald-900">
              📊 Final Monthly Report
            </h3>
            <div className="bg-white rounded-lg p-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b">
                <div>
                  <div className="text-xs text-gray-600">TS Days Worked</div>
                  <div className="font-semibold">10 days</div>
                </div>
                <div>
                  <div className="text-xs text-gray-600">CS Days Worked</div>
                  <div className="font-semibold">11 days</div>
                </div>
                <div>
                  <div className="text-xs text-gray-600">Inactive Days</div>
                  <div className="font-semibold">10 days</div>
                </div>
                <div>
                  <div className="text-xs text-gray-600">Basic Salary</div>
                  <div className="font-semibold text-blue-700">৳20,000</div>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Basic Salary</span>
                  <span className="font-semibold">৳20,000</span>
                </div>
                <div className="flex justify-between text-green-700">
                  <span>+ Net TS Incentive</span>
                  <span className="font-semibold">+৳1,725</span>
                </div>
                <div className="flex justify-between text-green-700">
                  <span>+ Net CS Incentive</span>
                  <span className="font-semibold">+৳120</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-emerald-700 pt-3 border-t-2 border-emerald-300">
                  <span>GROSS PAY</span>
                  <span>৳21,845</span>
                </div>
              </div>
            </div>
          </div>

          {/* Key Points */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <h4 className="font-semibold text-base mb-3 text-amber-900">
              🔑 Key Points to Remember
            </h4>
            <ul className="text-xs space-y-2 list-disc list-inside">
              <li>
                <strong>Role Date Filtering:</strong> Orders only count during
                active role periods (Jan 11-20 orders ignored)
              </li>
              <li>
                <strong>Target-based Incentive:</strong> Only extra
                orders/amount beyond target earn incentive
              </li>
              <li>
                <strong>Shipping Exclusion:</strong> Order value = Grand Total -
                Shipping Charge
              </li>
              <li>
                <strong>Conditional Deductions:</strong> Shipping deduction &
                penalty only apply to excess returns beyond the limit (e.g., if
                limit is 15% and actual is 25%, only the 10% excess orders are
                penalized)
              </li>
              <li>
                <strong>Excess-based Calculation:</strong> Excess orders =
                ⌈(excess%) × confirmed orders⌉, not all returned orders
              </li>
              <li>
                <strong>Full Salary:</strong> Basic salary remains full for the
                month regardless of role days
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Got it!</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
