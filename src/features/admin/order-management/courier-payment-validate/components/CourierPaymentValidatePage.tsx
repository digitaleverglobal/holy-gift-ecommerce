"use client";

import { useMemo, useRef, useState } from "react";
import { CircleAlert, Download, FileSpreadsheet, Loader2, RotateCcw, Search, Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

type MatchBy = "invoice-id" | "tracking-id";
type ResultFilter = "all" | "found" | "not-found" | "matched" | "mismatched";

interface ValidationRow {
  rowNumber: number;
  matchValue: string;
  found: boolean;
  orderId?: string;
  orderInvoiceId?: string;
  steadfastInvoiceId: string;
  trackingCode: string;
  customer: { name: string; phone: string; address: string };
  codInSheet: number;
  codInOrder?: number;
  codDifference?: number;
  codMatched?: boolean;
  codApproved?: boolean | null;
  courierChargeInSheet: number;
  courierChargeInOrder?: number;
  statusInSheet: string;
  paymentStatus: string;
  orderStatus?: string;
}

interface ValidationData {
  matchBy: MatchBy;
  fileName: string;
  summary: { totalRows: number; found: number; notFound: number; codMatched: number; codMismatched: number };
  results: ValidationRow[];
}

const formatAmount = (value?: number) =>
  `${(value ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Tk`;

const formatStatus = (status?: string) =>
  status ? status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) : "—";

const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function CourierPaymentValidatePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [courier, setCourier] = useState("steadfast");
  const [matchBy, setMatchBy] = useState<MatchBy>("invoice-id");
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [validation, setValidation] = useState<ValidationData | null>(null);
  const [filter, setFilter] = useState<ResultFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (validation?.results ?? []).filter((row) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "found" && row.found) ||
        (filter === "not-found" && !row.found) ||
        (filter === "matched" && row.found && row.codMatched) ||
        (filter === "mismatched" && row.found && !row.codMatched);
      const matchesSearch =
        !term ||
        [row.matchValue, row.orderInvoiceId, row.steadfastInvoiceId, row.trackingCode, row.customer.name, row.customer.phone]
          .some((value) => value?.toLowerCase().includes(term));
      return matchesFilter && matchesSearch;
    });
  }, [filter, search, validation]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;
    if (!selectedFile) return;
    if (!/\.(csv|xlsx)$/i.test(selectedFile.name)) {
      toast.error("Please select a CSV or XLSX file.");
      event.target.value = "";
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("File size must be 10 MB or less.");
      event.target.value = "";
      return;
    }
    setFile(selectedFile);
    setValidation(null);
    setSelectedRows(new Set());
  };

  const handleValidate = async () => {
    if (!file) {
      toast.error("Please select a Steadfast payment file first.");
      return;
    }
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("courier", courier);
      formData.append("matchBy", matchBy);
      const response = await fetch("/api/admin/order-management/courier-payment-validate", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Payment validation failed.");
      const data = payload.data as ValidationData;
      setValidation(data);
      setFilter("all");
      setSearch("");
      setSelectedRows(new Set(data.results.map((row) => row.rowNumber)));
      toast.success(`${data.summary.totalRows} rows validated successfully.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment validation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setCourier("steadfast");
    setMatchBy("invoice-id");
    setFile(null);
    setValidation(null);
    setFilter("all");
    setSearch("");
    setSelectedRows(new Set());
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleRow = (rowNumber: number) => {
    setSelectedRows((current) => {
      const next = new Set(current);
      if (next.has(rowNumber)) next.delete(rowNumber);
      else next.add(rowNumber);
      return next;
    });
  };

  const handleExport = () => {
    if (!validation) return;
    const rows = validation.results.filter((row) => selectedRows.has(row.rowNumber));
    if (rows.length === 0) {
      toast.error("Select at least one row to export.");
      return;
    }
    const headers = ["SL", "Order Invoice ID", "Steadfast Invoice", "Tracking Code", "Customer Name", "Phone", "COD in Sheet", "COD in Order", "COD Difference", "COD Status", "Courier Charge in Sheet", "Courier Charge in Order", "Status in Sheet", "Order Status", "Found"];
    const body = rows.map((row) =>
      [row.rowNumber, row.orderInvoiceId, row.steadfastInvoiceId, row.trackingCode, row.customer.name, row.customer.phone, row.codInSheet, row.codInOrder, row.codDifference, row.codMatched ? "Matched" : "Mismatched", row.courierChargeInSheet, row.courierChargeInOrder, row.statusInSheet, row.orderStatus, row.found ? "Yes" : "No"]
        .map(csvCell).join(","),
    );
    const blob = new Blob([[headers.map(csvCell).join(","), ...body].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "courier-payment-validation.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const summaryCards = validation
    ? [
        { label: "Total Rows", value: validation.summary.totalRows, tone: "text-foreground" },
        { label: "Found", value: validation.summary.found, tone: "text-emerald-600" },
        { label: "Not Found", value: validation.summary.notFound, tone: "text-destructive" },
        { label: "COD Matched", value: validation.summary.codMatched, tone: "text-cyan-600" },
        { label: "COD Mismatched", value: validation.summary.codMismatched, tone: "text-amber-600" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Courier Payment Validate</h1>
        <p className="mt-1 text-sm text-muted-foreground">Match Steadfast statements with orders by invoice or tracking ID.</p>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileSpreadsheet className="size-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Upload Courier Payment File</CardTitle>
              <CardDescription className="mt-1">Upload the original Steadfast CSV or XLSX statement.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 py-6 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="courier">Courier</Label>
            <Select value={courier} onValueChange={setCourier}>
              <SelectTrigger id="courier" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="steadfast">Steadfast</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="match-by">Match by</Label>
            <Select value={matchBy} onValueChange={(value) => setMatchBy(value as MatchBy)}>
              <SelectTrigger id="match-by" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice-id">Invoice ID</SelectItem>
                <SelectItem value="tracking-id">Tracking ID</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="courier-file">Payment file (.csv/.xlsx)</Label>
            <Input ref={fileInputRef} id="courier-file" type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="cursor-pointer file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium" />
            <p className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
              Required: {matchBy === "invoice-id" ? "Invoice" : "Tracking Code"}, COD Amount, Shipping Charge and Delivery Status. Maximum 10 MB.
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex-wrap gap-3 border-t bg-muted/20 py-4">
          <Button type="button" onClick={handleValidate} disabled={isLoading}>
            {isLoading ? <Loader2 className="animate-spin" /> : <Upload />}
            {isLoading ? "Validating..." : "Upload & Validate"}
          </Button>
          <Button type="button" variant="outline" onClick={handleReset} disabled={isLoading}><RotateCcw />Reset</Button>
          {file && <span className="ml-auto text-xs text-muted-foreground">{file.name}</span>}
        </CardFooter>
      </Card>

      {validation && (
        <>
          <Card className="gap-4 py-5">
            <CardHeader className="flex-row items-center justify-between px-5">
              <CardTitle>Validation Summary</CardTitle>
              <Badge variant="secondary">{validation.matchBy === "invoice-id" ? "Invoice ID" : "Tracking ID"}</Badge>
            </CardHeader>
            <CardContent className="grid gap-3 px-5 sm:grid-cols-2 xl:grid-cols-5">
              {summaryCards.map((item) => (
                <div key={item.label} className="rounded-lg border bg-background px-4 py-5 text-center">
                  <p className={`text-3xl font-bold tracking-tight ${item.tone}`}>{item.value.toLocaleString()}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-4 border-b py-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <CardTitle>Validation Table</CardTitle>
                <CardDescription className="mt-1">Showing {filteredRows.length.toLocaleString()} of {validation.summary.totalRows.toLocaleString()} rows</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-56 flex-1">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoice, tracking or customer" className="pl-9" />
                </div>
                <Select value={filter} onValueChange={(value) => setFilter(value as ResultFilter)}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All rows</SelectItem><SelectItem value="found">Found</SelectItem>
                    <SelectItem value="not-found">Not found</SelectItem><SelectItem value="matched">COD matched</SelectItem>
                    <SelectItem value="mismatched">COD mismatched</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={() => setSelectedRows(new Set(filteredRows.map((row) => row.rowNumber)))}>Check all</Button>
                <Button variant="outline" size="sm" onClick={() => setSelectedRows(new Set())}>Uncheck all</Button>
                <StrictUserPermissionsWrapper permission={PERMISSIONS.COURIER_PAYMENT_VALIDATE.EXPORT}>
                  <Button variant="outline" size="sm" onClick={handleExport}><Download />Export</Button>
                </StrictUserPermissionsWrapper>
              </div>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-10 pl-5">Select</TableHead><TableHead>SL</TableHead>
                    <TableHead>Order / Courier ID</TableHead><TableHead className="min-w-72">Customer Information</TableHead>
                    <TableHead>COD in Sheet</TableHead><TableHead>COD in Order</TableHead><TableHead>COD Diff</TableHead>
                    <TableHead>COD Status</TableHead><TableHead>COD Approved</TableHead><TableHead>Courier Charge</TableHead><TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row) => (
                    <TableRow key={row.rowNumber} data-state={selectedRows.has(row.rowNumber) ? "selected" : undefined}>
                      <TableCell className="pl-5"><Checkbox checked={selectedRows.has(row.rowNumber)} onCheckedChange={() => toggleRow(row.rowNumber)} aria-label={`Select row ${row.rowNumber}`} /></TableCell>
                      <TableCell>{row.rowNumber}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium text-primary">{row.orderInvoiceId || row.matchValue || "—"}</p>
                          <p className="text-xs text-muted-foreground">Invoice: {row.steadfastInvoiceId || "—"}</p>
                          <p className="text-xs text-muted-foreground">Tracking: {row.trackingCode || "—"}</p>
                          {!row.found && <Badge variant="destructive">Not found</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <div className="max-w-md space-y-0.5 text-sm leading-5">
                          <p><strong>Name:</strong> {row.customer.name || "—"}</p><p><strong>Phone:</strong> {row.customer.phone || "—"}</p>
                          <p className="text-muted-foreground"><strong className="text-foreground">Address:</strong> {row.customer.address || "—"}</p>
                        </div>
                      </TableCell>
                      <TableCell>{formatAmount(row.codInSheet)}</TableCell>
                      <TableCell>{row.found ? formatAmount(row.codInOrder) : "—"}</TableCell>
                      <TableCell className={row.codDifference && row.codDifference !== 0 ? "font-medium text-destructive" : ""}>{row.found ? formatAmount(row.codDifference) : "—"}</TableCell>
                      <TableCell>{row.found ? <Badge className={row.codMatched ? "border-emerald-200 bg-emerald-100 text-emerald-700" : "border-destructive/20 bg-destructive/10 text-destructive"}>{row.codMatched ? "Matched" : "Mismatched"}</Badge> : "—"}</TableCell>
                      <TableCell>{row.codApproved === null || row.codApproved === undefined ? "n/a" : row.codApproved ? "Yes" : "No"}</TableCell>
                      <TableCell><div className="space-y-1 text-xs"><p><span className="text-muted-foreground">In Sheet:</span> {formatAmount(row.courierChargeInSheet)}</p><p><span className="text-muted-foreground">In Order:</span> {row.found ? formatAmount(row.courierChargeInOrder) : "—"}</p></div></TableCell>
                      <TableCell><div className="space-y-1"><p>{row.statusInSheet || "—"}</p>{row.paymentStatus && <Badge variant="secondary">{row.paymentStatus}</Badge>}{row.found && <p className="text-xs text-muted-foreground">Order: {formatStatus(row.orderStatus)}</p>}</div></TableCell>
                    </TableRow>
                  ))}
                  {filteredRows.length === 0 && <TableRow><TableCell colSpan={11} className="h-32 text-center text-muted-foreground">No validation rows match the current filter.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
