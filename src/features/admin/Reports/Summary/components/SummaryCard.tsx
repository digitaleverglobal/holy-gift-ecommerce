import { TrendingUp, TrendingDown } from "lucide-react";

interface SummaryRow {
  type: string;
  amount: string;
  className?: string;
  orderCount?: string;
}

interface SummaryCardProps {
  title: string;
  subtitle?: string;
  rows: SummaryRow[];
  icon?: React.ReactNode;
}

export function SummaryCard({ title, subtitle, rows, icon }: SummaryCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          {icon && <div className="p-2 bg-gray-50 rounded-lg">{icon}</div>}
          <div>
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {rows.map((row, index) => {
              const isProfit =
                row.amount.includes("+") ||
                (row.type.toLowerCase().includes("profit") &&
                  !row.amount.includes("-"));
              const isLoss =
                row.amount.includes("-") ||
                (row.type.toLowerCase().includes("loss") &&
                  row.amount.includes("-"));

              return (
                <tr
                  key={index}
                  className="hover:bg-gray-50 transition-colors duration-150"
                >
                  <td
                    className={`px-6 py-4 text-sm ${
                      row.className || "text-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <span className="font-medium">{row.type}</span>
                        {row.orderCount && (
                          <div className="mt-1">
                            <span className="inline-flex items-center text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                              {row.orderCount}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td
                    className={`px-6 py-4 text-sm text-right ${
                      row.className || "text-gray-900"
                    }`}
                  >
                    <div className="flex items-center justify-end gap-2">
                      {isProfit && (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      )}
                      {isLoss && (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      )}
                      <span className="font-medium">{row.amount}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
