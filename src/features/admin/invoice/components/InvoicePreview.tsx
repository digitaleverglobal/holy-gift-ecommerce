// features/admin/invoice/components/InvoicePreview.tsx
"use client";

import { sampleInvoiceData } from "../lib/invoice-data";

interface InvoicePreviewProps {
  template: any;
  settings: any;
  orderData?: typeof sampleInvoiceData; // Optional order data prop
}

function hexToRgba(hex: string | undefined | null, alpha: number): string {
  if (!hex || typeof hex !== "string") {
    return `rgba(0, 0, 0, ${alpha})`; // Fallback to black
  }

  hex = hex.replace("#", "");
  if (hex.length !== 6) {
    return `rgba(0, 0, 0, ${alpha})`; // Fallback if hex is invalid
  }

  const r = Number.parseInt(hex.substring(0, 2), 16);
  const g = Number.parseInt(hex.substring(2, 4), 16);
  const b = Number.parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function InvoicePreview({
  template,
  settings,
  orderData,
}: InvoicePreviewProps) {
  const data = orderData ?? sampleInvoiceData;

  const renderTemplate = () => {
    if (!template || !settings) {
      return <div>Error: Missing template or settings</div>;
    }

    switch (template.type) {
      default:
        return (
          <DefaultTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
    }
  };

  return (
    <div className="bg-white border rounded-lg overflow-hidden print:border-0 print:overflow-visible print:p-0 print:a4-container">
      {renderTemplate()}
    </div>
  );
}

function DefaultTemplate({ template, settings, data }: any) {
  return (
    <div className="p-6 mx-auto max-w-4xl">
      {/* Header with green logo */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-start space-x-4">
          <div className="w-10 h-10 bg-green-500 flex items-center justify-center text-white font-bold">
            🌲
          </div>
          <div>
            <h2 className="text-lg font-bold">{data.company.name}</h2>
            <p className="text-sm">{data.company.phone}</p>
            <p className="text-sm">{data.company.address}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">Order No: #{data.orderNumber}</p>
          <p className="text-sm font-semibold">
            Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
          </p>
          <p className="text-sm font-semibold">COD: ৳{data.total.toFixed(2)}</p>
        </div>
      </div>

      {/* Billing info */}
      <div className="mb-4">
        <h3 className="font-semibold text-sm mb-2">BILLING TO:</h3>
        <p className="text-sm font-medium">{data.customer.name}</p>
        <p className="text-sm text-gray-600">{data.customer.address}</p>
        <p className="text-sm text-gray-600">{data.customer.phone}</p>
      </div>

      {/* Black header table */}
      <div className="bg-black text-white p-2 grid grid-cols-6 gap-2 text-xs font-semibold">
        <div className="col-span-3">ITEM NAME</div>
        <div className="text-center">PRICE</div>
        <div className="text-center">QTY</div>
        <div className="text-right">TOTAL</div>
      </div>

      {/* Product rows */}
      {data.products.map((product: any, index: number) => (
        <div
          key={index}
          className={`grid grid-cols-6 gap-2 p-2 text-xs border-b ${
            index % 2 === 0 ? "bg-gray-50" : "bg-white"
          }`}
        >
          <div className="col-span-3">{product.name}</div>
          <div className="text-center">৳{product.price.toFixed(2)}</div>
          <div className="text-center">{product.quantity}</div>
          <div className="text-right">৳{product.total.toFixed(2)}</div>
        </div>
      ))}

      {/* Totals */}
      <div className="flex justify-end mt-4">
        <div className="w-48 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Product Total:</span>
            <span>৳{data.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping:</span>
            <span>৳{data.shipping.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Payable Amount:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Paid:</span>
            <span>৳0.00</span>
          </div>
          <div className="flex justify-between bg-black text-white p-2 font-semibold">
            <span>Due:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6">
        <p className="text-sm">SIGNATURE</p>
        <div className="border-b border-black w-32 mt-4"></div>
      </div>

      <div className="flex mt-4 space-x-2">
        <div className="bg-black text-white p-2 flex-1 text-xs">
          <p>📧 {data.company.email || "test.me"}</p>
          <p>📞 {data.company.phone}</p>
        </div>
        <div className="bg-orange-500 text-white p-2 flex-1 text-xs text-center">
          Bottom Summary Test
        </div>
      </div>
    </div>
  );
}
