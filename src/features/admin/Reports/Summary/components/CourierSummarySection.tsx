import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CourierSummaryData {
  inCourier: string;
  inCourierOrders: string;
  receivableDelivered: string;
  receivableOrders: string;
  pendingReturn: string;
  pendingReturnOrders: string;
  totalOrders: string;
  totalAmount: string;
  purchaseAmountSalesItems: string;
  profitLoss: string;
}

interface CourierSummarySectionProps {
  data: CourierSummaryData;
}

export function CourierSummarySection({ data }: CourierSummarySectionProps) {
  return (
    <Card className="gap-1">
      <CardHeader className="pb-0">
        <CardTitle className="text-lg font-semibold">Courier Summary</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-hidden rounded-b-lg">
          {/* Main Courier Summary */}
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center justify-end gap-1">
                  Amount
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-blue-500" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Courier summary amounts</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span>In Courier</span>
                  <span className="text-xs text-gray-500 ml-1">
                    ({data.inCourierOrders})
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                  {data.inCourier}
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span>Receivable/Delivered</span>
                  <span className="text-xs text-gray-500 ml-1">
                    ({data.receivableOrders})
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                  {data.receivableDelivered}
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span>Pending Return</span>
                  <span className="text-xs text-gray-500 ml-1">
                    ({data.pendingReturnOrders})
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                  {data.pendingReturn}
                </td>
              </tr>
            </tbody>
          </table>

          {/* In Courier & Delivered Summary */}
          <div className="bg-gray-100 px-6 py-3">
            <h4 className="text-sm font-semibold text-gray-700">
              In Courier & Delivered Summary
            </h4>
          </div>
          <table className="w-full">
            <tbody className="bg-white divide-y divide-gray-200">
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  Total Orders
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                  {data.totalOrders}
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-1">
                  Total Amount
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-blue-500" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Total amount for courier and delivered orders</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                  {data.totalAmount}
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-orange-600">
                  Purchase amount of Sales Items
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-orange-600">
                  {data.purchaseAmountSalesItems}
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                  Profit/Loss
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium">
                  {data.profitLoss}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
