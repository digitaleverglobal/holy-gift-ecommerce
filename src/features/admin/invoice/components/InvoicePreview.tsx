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
      case "pos":
        return (
          <POSTemplate template={template} settings={settings} data={data} />
        );
      case "sticker":
        return (
          <StickerTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "multiple":
        return (
          <MultipleTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "courier":
        return (
          <CourierTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "compact":
        return (
          <CompactTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      default:
        return (
          <StandardTemplate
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

export function StandardTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoiceColor || "#000000";
  const headBg = hexToRgba(invoiceColor, 0.125);

  return (
    <div className="p-8 mx-auto" style={{ color: invoiceColor }}>
      {/* Header */}
      <div
        className="border-b-2 pb-6 mb-6"
        style={{ borderColor: invoiceColor }}
      >
        <div className="flex justify-between items-start">
          <div>
            {settings.enableLogo && (
              <div className="w-16 h-16 bg-gray-200 rounded mb-4 flex items-center justify-center">
                <span className="text-xs text-gray-500">LOGO</span>
              </div>
            )}
            <h1 className="text-3xl font-bold" style={{ color: invoiceColor }}>
              {settings.headerText || "INVOICE"}
            </h1>
            {settings.showInvoiceSerial && (
              <p className="text-gray-600">Invoice #{data.invoiceNumber}</p>
            )}
          </div>
          <div className="text-right">
            <h2 className="text-xl font-semibold">{data.company.name}</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">
              {data.company.address}
            </p>
            <p className="text-sm text-gray-600">{data.company.phone}</p>
          </div>
        </div>
      </div>

      {/* Customer Info */}
      {!settings.hideCustomerAddress && (
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="font-semibold mb-2">Bill To:</h3>
            <p className="font-medium">{data.customer.name}</p>
            <p className="text-sm text-gray-600 whitespace-pre-line">
              {data.customer.address}
            </p>
            <p className="text-sm text-gray-600">{data.customer.phone}</p>
          </div>
          <div className="text-right">
            <p>
              <span className="font-medium">Order Date:</span>{" "}
              {new Date(data.orderDate).toLocaleDateString()}
            </p>
            <p>
              <span className="font-medium">Order #:</span> {data.orderNumber}
            </p>
            {settings.enableCourierName && (
              <p>
                <span className="font-medium">Courier:</span> Express Delivery
              </p>
            )}
          </div>
        </div>
      )}

      {/* Products Table */}
      {settings.showProductInfo && (
        <div className="mb-6">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr style={{ backgroundColor: headBg }}>
                <th className="border border-gray-300 p-2 text-left">Item</th>
                {settings.showProductSKU && (
                  <th className="border border-gray-300 p-2">SKU</th>
                )}
                <th className="border border-gray-300 p-2 text-center">Qty</th>
                <th className="border border-gray-300 p-2 text-right">Price</th>
                <th className="border border-gray-300 p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((product: any) => (
                <tr key={product.id}>
                  <td className="border border-gray-300 p-2">{product.name}</td>
                  {settings.showProductSKU && (
                    <td className="border border-gray-300 p-2 text-center">
                      {product.sku}
                    </td>
                  )}
                  <td className="border border-gray-300 p-2 text-center">
                    {product.quantity}
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    ${product.price.toFixed(2)}
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    ${product.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Totals */}
      <div className="flex justify-end mb-6">
        <div className="w-64">
          <div className="flex justify-between py-1">
            <span>Subtotal:</span>
            <span>${data.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span>Tax:</span>
            <span>${data.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span>Shipping:</span>
            <span>${data.shipping.toFixed(2)}</span>
          </div>
          {data.discount > 0 && (
            <div className="flex justify-between py-1 text-green-600">
              <span>Discount:</span>
              <span>-${data.discount.toFixed(2)}</span>
            </div>
          )}
          <div className="border-t pt-2 mt-2">
            <div className="flex justify-between font-bold text-lg">
              <span>Total:</span>
              <span>${data.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-3">
        {settings.showDeliveryNote && data.notes.delivery && (
          <div>
            <h4 className="font-medium">Delivery Instructions:</h4>
            <p className="text-sm text-gray-600">{data.notes.delivery}</p>
          </div>
        )}
        {settings.showPackingNote && data.notes.packing && (
          <div>
            <h4 className="font-medium">Packing Notes:</h4>
            <p className="text-sm text-gray-600">{data.notes.packing}</p>
          </div>
        )}
      </div>

      {/* Barcode */}
      {settings.enableBarcode && (
        <div className="mt-6 text-center">
          <div className="inline-block">
            <div className="bg-black h-12 w-48 mb-2 relative">
              <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
                <span className="text-white text-xs">BARCODE</span>
              </div>
            </div>
            {settings.enableBarcodeNumber && (
              <p className="text-xs text-gray-600">{data.barcode}</p>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      {settings.footerText && (
        <div className="mt-8 pt-4 border-t text-center text-sm text-gray-600">
          {settings.footerText}
        </div>
      )}
    </div>
  );
}

export function POSTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-xs mx-auto font-mono text-sm">
      <div className="text-center mb-4">
        <h2 className="font-bold">{data.company.name.toUpperCase()}</h2>
        <p className="text-xs">{data.company.address.replace("\n", ", ")}</p>
        <p className="text-xs">{data.company.phone}</p>
        <div className="border-t border-dashed mt-2 pt-2">
          <p className="font-bold">RECEIPT</p>
          <p className="text-xs">#{data.orderNumber}</p>
        </div>
      </div>

      <div className="space-y-1 mb-4">
        {data.products.map((product: any, index: number) => (
          <div key={index}>
            <div className="flex justify-between">
              <span className="text-xs">{product.name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span>
                {product.quantity} x ${product.price.toFixed(2)}
              </span>
              <span>${product.total.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dashed pt-2">
        <div className="flex justify-between text-xs">
          <span>Subtotal:</span>
          <span>${data.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span>Tax:</span>
          <span>${data.tax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>TOTAL:</span>
          <span>${data.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="text-center mt-4 text-xs">
        <p>Thank you for your business!</p>
        <p>{new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
}

export function StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-3 max-w-sm mx-auto border-2 border-dashed border-gray-400">
      <div className="text-center">
        <h3 className="font-bold text-sm mb-1">
          {template.name.includes("Express")
            ? "EXPRESS DELIVERY"
            : "SHIPPING LABEL"}
        </h3>
        <div className="text-xs space-y-1">
          <p className="font-medium">{data.customer.name}</p>
          <p className="text-gray-600 text-xs">{data.customer.address}</p>
          <p className="font-mono">{data.orderNumber}</p>
          {settings.enableBarcode && (
            <div className="bg-black h-6 w-full mt-2 flex items-center justify-center">
              <span className="text-white text-xs">||||| ||| ||||||</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MultipleTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4">
      <div className="grid grid-rows-2 gap-4">
        {[1, 2].map((index) => (
          <div key={index} className="border p-3 text-xs">
            <StandardTemplate
              template={template}
              settings={settings}
              data={data}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CourierTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoiceColor || "#000000";

  return (
    <div className="p-6 max-w-lg mx-auto">
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold" style={{ color: invoiceColor }}>
          COURIER DELIVERY
        </h2>
        <p className="text-sm text-gray-600">Package Delivery Instructions</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
        <div>
          <h4 className="font-medium">From:</h4>
          <p>{data.company.name}</p>
          <p className="text-xs text-gray-600">{data.company.address}</p>
        </div>
        <div>
          <h4 className="font-medium">To:</h4>
          <p>{data.customer.name}</p>
          <p className="text-xs text-gray-600">{data.customer.address}</p>
        </div>
      </div>

      <div className="bg-gray-50 p-3 rounded mb-4">
        <p className="text-sm">
          <span className="font-medium">Order #:</span> {data.orderNumber}
        </p>
        <p className="text-sm">
          <span className="font-medium">Items:</span> {data.products.length}{" "}
          items
        </p>
        <p className="text-sm">
          <span className="font-medium">COD Amount:</span> $
          {data.total.toFixed(2)}
        </p>
      </div>

      {settings.enableBarcode && (
        <div className="text-center">
          <div className="bg-black h-8 w-full mb-1 flex items-center justify-center">
            <span className="text-white text-xs">|||||| |||| |||||| ||||</span>
          </div>
          <p className="text-xs text-gray-600">{data.barcode}</p>
        </div>
      )}
    </div>
  );
}

export function CompactTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoiceColor || "#000000";

  return (
    <div className="p-4 max-w-md mx-auto text-sm">
      <div className="text-center mb-3">
        <h2 className="font-bold text-lg" style={{ color: invoiceColor }}>
          INVOICE
        </h2>
        <p className="text-xs">#{data.invoiceNumber}</p>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between">
          <span className="font-medium">Customer:</span>
          <span>{data.customer.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Order:</span>
          <span>{data.orderNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Date:</span>
          <span>{new Date(data.orderDate).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="border-t border-b py-2 mb-2">
        {data.products.map((product: any, index: number) => (
          <div key={index} className="flex justify-between text-xs mb-1">
            <span>
              {product.quantity}x {product.name}
            </span>
            <span>${product.total.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="text-right">
        <div className="flex justify-between font-bold">
          <span>Total:</span>
          <span>${data.total.toFixed(2)}</span>
        </div>
      </div>

      {settings.footerText && (
        <div className="mt-3 text-center text-xs text-gray-600">
          {settings.footerText}
        </div>
      )}
    </div>
  );
}
