import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SummaryRow {
  type: string;
  amount: string;
  className?: string;
  hasTooltip?: boolean;
  tooltipContent?: string;
  orderCount?: string;
}

interface SummaryCardProps {
  title: string;
  subtitle?: string;
  rows: SummaryRow[];
}

export function SummaryCard({ title, subtitle, rows }: SummaryCardProps) {
  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold">
          {title}
          {subtitle && (
            <span className="text-sm font-normal text-blue-600 ml-2">
              {subtitle}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-hidden rounded-b-lg">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rows.map((row, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td
                    className={`px-6 py-4 whitespace-nowrap text-sm ${
                      row.className || "text-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{row.type}</span>
                      {row.orderCount && (
                        <span className="text-xs text-gray-500">
                          ({row.orderCount})
                        </span>
                      )}
                      {row.hasTooltip && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-blue-500" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{row.tooltipContent}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </td>
                  <td
                    className={`px-6 py-4 whitespace-nowrap text-sm text-right ${
                      row.className || "text-gray-900"
                    }`}
                  >
                    {row.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
