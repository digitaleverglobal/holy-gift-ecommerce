"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ExportFormat = "csv" | "xlsx";

/** Params that only affect the current page view, not which customers match. */
const VIEW_ONLY_PARAMS = ["page", "limit", "product_labels"];

function filenameFrom(response: Response, fallback: string) {
  const header = response.headers.get("Content-Disposition") || "";
  return /filename="?([^";]+)"?/i.exec(header)?.[1] || fallback;
}

export function CustomerExportButton({ total }: { total: number }) {
  const searchParams = useSearchParams();
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  const download = async (format: ExportFormat) => {
    const params = new URLSearchParams(searchParams.toString());
    VIEW_ONLY_PARAMS.forEach((key) => params.delete(key));
    params.set("format", format);

    setExporting(format);
    const toastId = toast.loading(
      `Preparing ${format === "csv" ? "CSV" : "Excel"} export of ${total.toLocaleString()} customers...`,
    );
    try {
      const response = await fetch(`/api/admin/customers/export?${params}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.error?.message || body?.message || "Export failed",
        );
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFrom(response, `customers.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      const count = Number(response.headers.get("X-Total-Count"));
      toast.success(
        Number.isFinite(count)
          ? `Exported ${count.toLocaleString()} customers`
          : "Export downloaded",
        { id: toastId },
      );
    } catch (error) {
      toast.error((error as Error).message || "Export failed", {
        id: toastId,
      });
    } finally {
      setExporting(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={!!exporting || total === 0}>
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {exporting ? "Exporting..." : "Export"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="font-normal text-muted-foreground">
          All {total.toLocaleString()} filtered customers
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => download("csv")}>
          <FileText className="h-4 w-4" />
          Download CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => download("xlsx")}>
          <FileSpreadsheet className="h-4 w-4" />
          Download Excel (.xlsx)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
