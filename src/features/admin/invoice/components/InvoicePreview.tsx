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

  switch (template.id) {
    case "default":
      return (
        <DefaultTemplate template={template} settings={settings} data={data} />
      );
    case "style-3":
      return (
        <Style3Template template={template} settings={settings} data={data} />
      );
    case "style-4":
      return (
        <Style4Template template={template} settings={settings} data={data} />
      );
    case "style-6":
      return (
        <Style6Template template={template} settings={settings} data={data} />
      );
    case "style-7":
      return (
        <Style7Template template={template} settings={settings} data={data} />
      );
    case "style-15-a5":
      return (
        <Style15A5Template
          template={template}
          settings={settings}
          data={data}
        />
      );
    default:
      // Original standard template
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
                <h1
                  className="text-2xl font-semibold"
                  style={{ color: invoiceColor }}
                >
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
                  <span className="font-medium">Order #:</span>{" "}
                  {data.orderNumber}
                </p>
                {settings.enableCourierName && (
                  <p>
                    <span className="font-medium">Courier:</span> Express
                    Delivery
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
                    <th className="border border-gray-300 p-2 text-left">
                      Item
                    </th>
                    {settings.showProductSKU && (
                      <th className="border border-gray-300 p-2">SKU</th>
                    )}
                    <th className="border border-gray-300 p-2 text-center">
                      Qty
                    </th>
                    <th className="border border-gray-300 p-2 text-right">
                      Price
                    </th>
                    <th className="border border-gray-300 p-2 text-right">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((product: any) => (
                    <tr key={product.id}>
                      <td className="border border-gray-300 p-2">
                        {product.name}
                      </td>
                      {settings.showProductSKU && (
                        <td className="border border-gray-300 p-2 text-center">
                          {product.sku}
                        </td>
                      )}
                      <td className="border border-gray-300 p-2 text-center">
                        {product.quantity}
                      </td>
                      <td className="border border-gray-300 p-2 text-right">
                        ৳{product.price.toFixed(2)}
                      </td>
                      <td className="border border-gray-300 p-2 text-right">
                        ৳{product.total.toFixed(2)}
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
                <span>৳{data.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Tax:</span>
                <span>৳{data.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Shipping:</span>
                <span>৳{data.shipping.toFixed(2)}</span>
              </div>
              {data.discount > 0 && (
                <div className="flex justify-between py-1 text-green-600">
                  <span>Discount:</span>
                  <span>-৳{data.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span>৳{data.total.toFixed(2)}</span>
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

function Style3Template({ template, settings, data }: any) {
  return (
    <div className="p-6 mx-auto max-w-4xl">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-start space-x-4">
          <div className="w-10 h-10 bg-green-500 flex items-center justify-center text-white">
            🌲
          </div>
          <div>
            <h3 className="font-semibold text-sm mb-1">Bill To:</h3>
            <p className="text-sm font-medium">{data.customer.name}</p>
            <p className="text-sm">{data.customer.phone}</p>
            <p className="text-sm text-gray-600">{data.customer.address}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">
            Invoice No: #{data.orderNumber}
          </p>
          <p className="text-sm font-semibold">
            Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
          </p>
          <p className="text-sm font-semibold">COD: ৳{data.total.toFixed(2)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="border border-gray-300 mb-4">
        <div className="bg-gray-100 grid grid-cols-10 gap-2 p-2 text-xs font-semibold">
          <div>SL</div>
          <div className="col-span-4">Item Name</div>
          <div className="col-span-2 text-center">Unit Price</div>
          <div className="text-center">Qty</div>
          <div className="col-span-2 text-right">Amount</div>
        </div>

        {data.products.map((product: any, index: number) => (
          <div
            key={index}
            className="grid grid-cols-10 gap-2 p-2 text-xs border-t border-gray-300"
          >
            <div>{index + 1}</div>
            <div className="col-span-4">{product.name}</div>
            <div className="col-span-2 text-center">
              ৳{product.price.toFixed(2)}
            </div>
            <div className="text-center">{product.quantity}</div>
            <div className="col-span-2 text-right">
              ৳{product.total.toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      {/* Contact and totals */}
      <div className="flex justify-between">
        <div className="text-xs space-y-1">
          <p>📧 {data.company.email || "sarkerfood@gmail.com"}</p>
          <p>🌐 {data.company.website || "test.me"}</p>
          <p>📍 {data.company.address}</p>
        </div>
        <div className="w-40 space-y-1 text-xs">
          <div className="flex justify-between">
            <span>Sub Total:</span>
            <span>৳{data.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery Fee:</span>
            <span>৳{data.shipping.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Grand Total:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Payment:</span>
            <span>৳0.00</span>
          </div>
          <div className="flex justify-between bg-black text-white p-1 font-semibold">
            <span>Due:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="text-center mt-4">
        <p className="text-xs">Hotline: {data.company.phone}</p>
      </div>
    </div>
  );
}

function Style4Template({ template, settings, data }: any) {
  // Same as Style 3 but with slight layout differences
  return <Style3Template template={template} settings={settings} data={data} />;
}

function Style6Template({ template, settings, data }: any) {
  return (
    <div className="p-6 mx-auto max-w-4xl">
      {/* Header with blue checkmark */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-start space-x-4">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white text-lg">
            ✓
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

      {/* Billing section */}
      <div className="mb-4">
        <h3 className="font-semibold text-sm mb-2">BILLING TO:</h3>
        <p className="text-sm font-medium">{data.customer.name}</p>
        <p className="text-sm text-gray-600">{data.customer.address}</p>
        <p className="text-sm text-gray-600">{data.customer.phone}</p>
      </div>

      {/* Product table with images */}
      <div className="bg-black text-white p-2 grid grid-cols-6 gap-2 text-xs font-semibold mb-0">
        <div className="col-span-3">ITEM NAME</div>
        <div className="text-center">PRICE</div>
        <div className="text-center">QTY</div>
        <div className="text-right">TOTAL</div>
      </div>

      {data.products.map((product: any, index: number) => (
        <div
          key={index}
          className={`grid grid-cols-6 gap-2 p-2 text-xs border-b items-center ${
            index % 2 === 0 ? "bg-gray-50" : "bg-white"
          }`}
        >
          <div className="col-span-3 flex items-center space-x-2">
            <div className="w-8 h-8 bg-gray-200 flex items-center justify-center text-xs">
              IMG
            </div>
            <span>{product.name}</span>
          </div>
          <div className="text-center">৳{product.price.toFixed(2)}</div>
          <div className="text-center">{product.quantity}</div>
          <div className="text-right">৳{product.total.toFixed(2)}</div>
        </div>
      ))}

      {/* Totals and signature */}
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
          <div className="flex justify-between bg-orange-500 text-white p-2 font-semibold">
            <span>Due:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm">SIGNATURE</p>
        <div className="border-b border-black w-32 mt-4"></div>
      </div>

      <div className="mt-2">
        <p className="text-xs">Packing Note: Packing Note ok</p>
      </div>

      <div className="flex mt-4 space-x-2">
        <div className="bg-black text-white p-2 flex-1 text-xs">
          <p>🌐 sarkerit.info</p>
          <p>📞 {data.company.phone}</p>
        </div>
        <div className="bg-orange-500 text-white p-2 flex-1 text-xs text-center">
          Bottom Summary
        </div>
      </div>
    </div>
  );
}

function Style7Template({ template, settings, data }: any) {
  return (
    <div className="p-6 mx-auto max-w-4xl">
      {/* First invoice */}
      <div className="mb-8">
        <Style6Template template={template} settings={settings} data={data} />
      </div>

      {/* Dotted separator */}
      <div className="border-t border-dashed border-gray-400 pt-4">
        {/* Delivery slip version */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white text-lg">
              ✓
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold">Pathao</h3>
              <p className="text-sm">Delivery ID : 123</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs">Invoice No: #{data.orderNumber}</p>
            <p className="text-xs">
              Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
            </p>
            <div className="bg-orange-500 text-white px-2 py-1 mt-1">
              <p className="text-xs font-semibold">
                Due Amount: ৳{data.total.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-sm">Bill To:</h4>
          <p className="text-sm">{data.customer.name}</p>
          <p className="text-sm">{data.customer.phone}</p>
          <p className="text-sm text-gray-600">{data.customer.address}</p>
        </div>
      </div>
    </div>
  );
}

function Style8StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-sm mx-auto border border-gray-300">
      <div className="flex justify-between text-xs mb-4">
        <div>
          <p className="font-semibold">{data.company.name}</p>
          <p>{data.company.address}</p>
          <p>Phone: {data.company.phone}</p>
          <p>Email: {data.company.email || "sarkerfood@gmail.com"}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold">Invoice: #{data.orderNumber}</p>
          <p>Date: {new Date(data.orderDate).toLocaleDateString()}</p>
          <p>Customer: {data.customer.name}</p>
          <p>Phone: {data.customer.phone}</p>
          <p className="text-xs">{data.customer.address}</p>
        </div>
      </div>

      <div className="border border-black">
        <div className="bg-gray-100 grid grid-cols-5 gap-1 p-1 text-xs font-semibold">
          <div className="col-span-3">Product</div>
          <div className="text-center">Qty</div>
          <div className="text-right">Total</div>
        </div>
        {data.products.map((product: any, index: number) => (
          <div
            key={index}
            className="grid grid-cols-5 gap-1 p-1 text-xs border-t"
          >
            <div className="col-span-3">
              <p>{product.name}</p>
              <p className="text-xs">Price: ৳{product.price.toFixed(2)}</p>
            </div>
            <div className="text-center">{product.quantity}</div>
            <div className="text-right">৳{product.total.toFixed(2)}</div>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-2 text-xs">
        <div>
          <p>Courier: Pathao</p>
          <p>Courier ID: 123456</p>
        </div>
        <div className="text-right">
          <p>Subtotal: ৳{data.subtotal.toFixed(2)}</p>
          <p>Shipping: ৳{data.shipping.toFixed(2)}</p>
          <p>Paid: ৳0.00</p>
          <p className="font-semibold">Due: ৳{data.total.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}

function Style9StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-3 max-w-xs mx-auto">
      <div className="text-center mb-3">
        <p className="font-semibold text-sm">{data.company.name}</p>
        <p className="text-xs">{data.company.address}</p>
        <p className="text-xs">{data.company.phone}</p>
      </div>

      <div className="mb-3">
        <p className="text-sm font-semibold">
          Date: {new Date(data.orderDate).toLocaleDateString()}
        </p>
        <p className="text-sm font-semibold">Customer: {data.customer.name}</p>
        <p className="text-xs">{data.customer.phone}</p>
        <p className="text-xs">{data.customer.address}</p>
      </div>

      <div className="border border-black p-2 mb-3 text-xs">
        <p>
          test variation Size: M, Test Test: Red{" "}
          <span className="font-semibold">
            Price: ৳{data.products[0]?.price.toFixed(2) || "200.00"}
          </span>
        </p>
        <div className="flex justify-between mt-1">
          <span>1Q.</span>
          <span>৳{data.products[0]?.total.toFixed(2) || "200.00"}</span>
        </div>
      </div>

      {/* Barcode */}
      <div className="text-center mb-3">
        <div className="bg-black h-6 w-24 mx-auto mb-1 flex items-center justify-center">
          <span className="text-white text-xs">|||||| ||||</span>
        </div>
        <p className="font-semibold">3247</p>
      </div>

      <div className="text-right text-xs">
        <p className="font-semibold">Subtotal: ৳{data.subtotal.toFixed(2)}</p>
        <p className="font-semibold">Paid: ৳0.00</p>
        <p className="font-semibold text-sm">COD: ৳{data.total.toFixed(2)}</p>
      </div>
    </div>
  );
}

function Style10StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="max-w-xs mx-auto">
      {/* Black header */}
      <div className="bg-black text-white p-2 mb-2">
        <p className="text-sm font-bold text-center">
          HELP LINE: {data.company.phone}
        </p>
      </div>

      <div className="text-center mb-3">
        <p className="text-lg font-bold">Invoice: #{data.orderNumber}</p>
        <p className="text-base mt-1">Customer Name</p>
        <p className="text-sm mt-1">{data.customer.phone}</p>
      </div>

      <div className="text-center mb-3">
        <p className="text-sm">
          {data.products[0]?.name || "Product Title"} x{" "}
          {data.products[0]?.quantity || 1} - ৳
          {data.products[0]?.price.toFixed(2) || "1.00"}
        </p>
        <p className="text-base font-bold mt-1">
          COD: ৳{data.total.toFixed(2)}
        </p>
      </div>

      {/* Black footer */}
      <div className="bg-black text-white p-2">
        <p className="text-xs text-center">পার্সেল সাবধানে ব্যবহার করবেন</p>
      </div>
    </div>
  );
}

export function StickerTemplate({ template, settings, data }: any) {
  switch (template.id) {
    case "style-8-sticker":
      return (
        <Style8StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-9-sticker":
      return (
        <Style9StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-10-sticker":
      return (
        <Style10StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-21-sticker":
      return (
        <Style21StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-17-sticker":
      return (
        <Style17StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-20-sticker":
      return (
        <Style20StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-14-sticker":
      return (
        <Style14StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-18-sticker":
      return (
        <Style18StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-23-sticker":
      return (
        <Style23StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-24-sticker":
      return (
        <Style24StickerTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    default:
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
                  <span className="text-white text-xs">|||||| ||||</span>
                </div>
              )}
            </div>
          </div>
        </div>
      );
  }
}

export function POSTemplate({ template, settings, data }: any) {
  if (template.id === "style-2-pos") {
    return (
      <div className="p-4 max-w-xs mx-auto font-mono text-sm">
        <div className="text-center mb-4">
          <h2 className="font-bold text-lg">POS Invoice</h2>
          <p className="font-bold">{data.company.name}</p>
          <p className="text-xs">{data.company.address}</p>
          <p className="text-xs">Phone: {data.company.phone}</p>
          <p className="text-xs">
            Email: {data.company.email || "sarkerfood@gmail.com"}
          </p>
        </div>

        <div className="mb-3 text-xs">
          <p>Customer: {data.customer.name}</p>
          <p>Date: {new Date(data.orderDate).toLocaleDateString()}</p>
          <p>Invoice #: {data.orderNumber}</p>
        </div>

        <div className="border-t border-b py-2 mb-3">
          <div className="flex justify-between mb-2 text-xs font-semibold">
            <span>Product</span>
            <span>Qty</span>
            <span>Total</span>
          </div>

          {data.products.map((product: any, index: number) => (
            <div key={index} className="mb-2">
              <p className="text-xs">{product.name}</p>
              <div className="flex justify-between text-xs">
                <span>Price: ৳{product.price.toFixed(2)}</span>
                <span>{product.quantity}</span>
                <span>৳{product.total.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-right mb-3 text-xs">
          <p>Subtotal: ৳{data.subtotal.toFixed(2)}</p>
          <p>Shipping: ৳{data.shipping.toFixed(2)}</p>
          <p>Paid: ৳0.00</p>
          <p className="font-bold text-sm">Due: ৳{data.total.toFixed(2)}</p>
        </div>

        <div className="text-center text-xs">
          <p>Thank you for shopping with us!</p>
        </div>
      </div>
    );
  }

  // Original POS template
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
                {product.quantity} x ৳{product.price.toFixed(2)}
              </span>
              <span>৳{product.total.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dashed pt-2">
        <div className="flex justify-between text-xs">
          <span>Subtotal:</span>
          <span>৳{data.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span>Tax:</span>
          <span>৳{data.tax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>TOTAL:</span>
          <span>৳{data.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="text-center mt-4 text-xs">
        <p>Thank you for your business!</p>
        <p>{new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
}

export function MultipleTemplate({ template, settings, data }: any) {
  switch (template.id) {
    case "style-12-multiple":
      return (
        <Style12MultipleTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-11-multiple":
      return (
        <Style11MultipleTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-16-multiple":
      return (
        <Style16MultipleTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    case "style-22-multiple":
      return (
        <Style22MultipleTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    default:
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
}

export function CourierTemplate({ template, settings, data }: any) {
  switch (template.id) {
    case "style-19-courier":
      return (
        <Style19CourierTemplate
          template={template}
          settings={settings}
          data={data}
        />
      );
    default:
      const invoiceColor = settings.invoiceColor || "#000000";

      return (
        <div className="p-6 max-w-lg mx-auto">
          <div className="text-center mb-4">
            <h2 className="text-xl font-bold" style={{ color: invoiceColor }}>
              COURIER DELIVERY
            </h2>
            <p className="text-sm text-gray-600">
              Package Delivery Instructions
            </p>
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
              <span className="font-medium">COD Amount:</span> ৳
              {data.total.toFixed(2)}
            </p>
          </div>

          {settings.enableBarcode && (
            <div className="text-center">
              <div className="bg-black h-8 w-full mb-1 flex items-center justify-center">
                <span className="text-white text-xs">
                  |||||| |||| |||||| ||||
                </span>
              </div>
              <p className="text-xs text-gray-600">{data.barcode}</p>
            </div>
          )}
        </div>
      );
  }
}

function Style21StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-sm mx-auto border border-gray-300">
      {/* BizMation logo */}
      <div className="flex items-center space-x-2 mb-3">
        <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center text-white text-xs">
          🤖
        </div>
        <span className="text-cyan-600 font-bold text-lg">BizMation</span>
      </div>

      <div className="text-xs mb-3">
        <p className="font-semibold">SL: 1</p>
        <p className="font-semibold">BizMation</p>
        <p>{new Date(data.orderDate).toLocaleDateString()}</p>
        <p className="font-semibold">Customer: {data.customer.name}</p>
        <p>{data.customer.phone}</p>
        <p className="text-xs">{data.customer.address}</p>
      </div>

      <div className="border border-black mb-3">
        <div className="grid grid-cols-3 gap-1 p-1 text-xs font-semibold border-b">
          <div>Product 1</div>
          <div className="text-center">1Q.</div>
          <div className="text-right">
            ৳{data.products[0]?.total.toFixed(2) || "1,000.00"}
          </div>
        </div>
        <div className="p-1 text-xs">
          <p>Price: ৳{data.products[0]?.price.toFixed(2) || "1,000.00"}</p>
        </div>
      </div>

      {/* Barcode */}
      <div className="text-center mb-3">
        <div className="bg-black h-6 w-32 mx-auto mb-1 flex items-center justify-center">
          <span className="text-white text-xs">|||||| ||||</span>
        </div>
        <p className="font-semibold text-xs">5543</p>
      </div>

      <div className="text-right text-xs">
        <p>Subtotal: ৳{data.subtotal.toFixed(2)}</p>
        <p>Shipping: ৳{data.shipping.toFixed(2)}</p>
        <p>Paid: ৳0.00</p>
        <p className="font-semibold">COD: ৳{data.total.toFixed(2)}</p>
      </div>

      <div className="text-center mt-3 text-xs">
        <p>Shipping Note</p>
      </div>
    </div>
  );
}

function Style12MultipleTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-md mx-auto">
      {/* Header with robot icon */}
      <div className="flex justify-between items-start mb-4">
        <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center text-xs">
          🤖
        </div>
        <div className="text-right text-xs">
          <p className="font-semibold">Invoice No: #{data.orderNumber}</p>
          <p className="font-semibold">
            Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
          </p>
          <div className="bg-orange-500 text-white px-2 py-1 mt-1">
            <p className="font-semibold">
              Due Amount: ৳{data.total.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      <div className="text-xs">
        <p className="font-semibold">Bill To:</p>
        <p>BizMation</p>
        <p>{data.customer.phone}</p>
        <p>{data.customer.address}</p>
      </div>

      <div className="border-t border-dotted border-gray-400 mt-4 pt-2">
        <p className="text-xs text-center">Delivery Note</p>
      </div>
    </div>
  );
}

function Style19CourierTemplate({ template, settings, data }: any) {
  return (
    <div className="p-3 max-w-xs mx-auto text-center">
      {/* BizMation logo */}
      <div className="flex items-center justify-center space-x-2 mb-2">
        <div className="w-6 h-6 bg-cyan-500 rounded flex items-center justify-center text-white text-xs">
          🤖
        </div>
        <span className="text-cyan-600 font-bold">BizMation</span>
      </div>

      <div className="text-sm font-bold mb-1">Courier Name</div>
      <div className="text-xs font-mono mb-1">DI2204259BBT2Q</div>
      <div className="text-xs">SL: 1</div>
    </div>
  );
}

function Style17StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-2 max-w-xs mx-auto text-center">
      <div className="text-xs">
        <p className="font-mono">{data.customer.phone}</p>
        <p className="mt-1">
          স্ট্রাইলিশ ৩ ইউনিক ম্যাটিং কাপল সেট(পাউডি+শাওয়ারি)--116 Size: 44 x 1
          Pcs
        </p>
      </div>
    </div>
  );
}

function Style20StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-md mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center text-white text-xs">
            🤖
          </div>
          <span className="text-cyan-600 font-bold text-lg">BizMation</span>
        </div>
        <div className="bg-black text-white px-3 py-1 rounded-full text-xs">
          RX Courier: RX73437625
        </div>
      </div>

      <div className="text-xs mb-3">
        <p className="font-semibold">ID: #5518</p>
      </div>

      {/* Barcode */}
      <div className="mb-4">
        <div className="bg-black h-8 w-24 mb-1 flex items-center justify-center">
          <span className="text-white text-xs">|||||| ||||</span>
        </div>
        <p className="font-semibold text-xs">5518</p>
      </div>

      {/* Customer info in rounded box */}
      <div className="border-2 border-gray-400 rounded-lg p-3 mb-3 text-xs">
        <p className="font-semibold">Name: {data.customer.name}</p>
        <p className="font-semibold">Phone: {data.customer.phone}</p>
        <p className="font-semibold">Address: {data.customer.address}</p>
      </div>

      {/* Product info in rounded box */}
      <div className="border-2 border-gray-400 rounded-lg p-2 mb-3 text-xs text-center">
        <p>v--fghfgh x 1 - ৳{data.products[0]?.price.toFixed(2) || "546.00"}</p>
      </div>

      {/* COD info */}
      <div className="border-2 border-gray-400 rounded-lg p-2 text-xs">
        <div className="flex justify-between">
          <span className="font-semibold">COD</span>
          <span className="font-semibold">৳{data.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-3 text-xs">
        <p className="font-semibold">Note: testing ok</p>
      </div>
    </div>
  );
}

function Style11MultipleTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-md mx-auto">
      {/* Header with robot icon */}
      <div className="flex justify-between items-start mb-4">
        <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center text-xs">
          🤖
        </div>
        <div className="text-right text-xs">
          <p className="font-semibold">Invoice No: #{data.orderNumber}</p>
          <p className="font-semibold">
            Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
          </p>
          <p className="font-semibold">COD: ৳{data.total.toFixed(2)}</p>
        </div>
      </div>

      <div className="text-xs mb-4">
        <p className="font-semibold">Bill To:</p>
        <p>BizMation</p>
        <p>{data.customer.phone}</p>
        <p>{data.customer.address}</p>
      </div>

      {/* Table */}
      <div className="border border-gray-300 mb-4">
        <div className="bg-gray-100 grid grid-cols-10 gap-1 p-2 text-xs font-semibold">
          <div>SL</div>
          <div className="col-span-4">Item Name</div>
          <div className="col-span-2 text-center">Unit Price</div>
          <div className="text-center">Qty</div>
          <div className="col-span-2 text-right">Amount</div>
        </div>

        {data.products.map((product: any, index: number) => (
          <div
            key={index}
            className="grid grid-cols-10 gap-1 p-2 text-xs border-t border-gray-300"
          >
            <div>{index + 1}</div>
            <div className="col-span-4">{product.name}</div>
            <div className="col-span-2 text-center">
              ৳{product.price.toFixed(2)}
            </div>
            <div className="text-center">{product.quantity}</div>
            <div className="col-span-2 text-right">
              ৳{product.total.toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dotted border-gray-400 pt-2">
        <p className="text-xs text-center">Delivery Note</p>
      </div>
    </div>
  );
}

function Style14StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-xs mx-auto text-center">
      <div className="text-lg font-bold mb-2">
        #{data.orderNumber.slice(-3) || "106"}
      </div>
      <div className="text-sm font-semibold mb-1">Pathao: etdfbret56</div>
      <div className="text-sm font-semibold mb-1">Test Parcel 5</div>
      <div className="text-sm mb-2">{data.customer.phone}</div>
      <div className="text-xs">
        vb Size: 100 Gram x 1 Pcs -{" "}
        <span className="font-semibold">
          Price: ৳{data.products[0]?.price.toFixed(2) || "100.00"}
        </span>
      </div>
      <div className="text-xs mt-2">SL: 2</div>
    </div>
  );
}

function Style18StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-lg mx-auto">
      {/* Barcode at top */}
      <div className="text-center mb-4">
        <div className="bg-black h-6 w-32 mx-auto mb-1 flex items-center justify-center">
          <span className="text-white text-xs">|||||| ||||</span>
        </div>
        <p className="font-semibold text-xs">5502</p>
        <p className="text-xs">Pathao: DI080425KUHV24</p>
      </div>

      {/* BizMation logo */}
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center text-white text-xs">
          🤖
        </div>
        <span className="text-cyan-600 font-bold text-lg">BizMation</span>
      </div>

      {/* Product table */}
      <div className="border border-gray-300 mb-4">
        {data.products.slice(0, 3).map((product: any, index: number) => (
          <div
            key={index}
            className="grid grid-cols-4 gap-2 p-2 text-xs border-b border-gray-300 last:border-b-0"
          >
            <div className="col-span-2">{product.name}</div>
            <div className="text-center">1 Qty.</div>
            <div className="text-right">৳{product.total.toFixed(2)}</div>
          </div>
        ))}
      </div>

      {/* Recipient info */}
      <div className="text-xs mb-4">
        <p className="font-semibold">Recipient: {data.customer.name}</p>
        <p className="font-semibold">Phone: {data.customer.phone}</p>
        <p>{data.customer.address}</p>
      </div>

      {/* Company info */}
      <div className="border border-gray-300 p-2 text-xs">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-semibold">BizMation</p>
            <p>{data.company.address}</p>
            <p>{data.company.phone}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">Item Qty: {data.products.length}</p>
            <p>{new Date(data.orderDate).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Style15A5Template({ template, settings, data }: any) {
  return (
    <div className="p-6 mx-auto max-w-4xl bg-cyan-50">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-cyan-500 rounded flex items-center justify-center text-white text-lg">
            🤖
          </div>
          <span className="text-cyan-600 font-bold text-2xl">BizMation</span>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">Invoice: #{data.orderNumber}</p>
          <p className="font-semibold">
            Date: {new Date(data.orderDate).toLocaleDateString()}
          </p>
          <p className="font-semibold">
            Print: {new Date().toLocaleDateString()}
          </p>
          <p className="text-xs">{new Date().toLocaleTimeString()}</p>
        </div>
      </div>

      <div className="mb-4 text-sm">
        <p>{data.company.address}</p>
        <p>Hotline: {data.company.phone}</p>
        <p>bizmation.io</p>
      </div>

      <div className="border-b border-gray-400 mb-4"></div>

      {/* Customer info */}
      <div className="mb-4 text-sm">
        <p>
          <span className="font-semibold">Name:</span> {data.customer.name}
        </p>
        <p>
          <span className="font-semibold">Phone:</span> {data.customer.phone}
        </p>
        <p>
          <span className="font-semibold">Address:</span>{" "}
          {data.customer.address}
        </p>
      </div>

      {/* Table */}
      <div className="border border-gray-300 mb-4">
        <div className="bg-gray-100 grid grid-cols-12 gap-1 p-2 text-xs font-semibold">
          <div>SL</div>
          <div className="col-span-2">Item Code</div>
          <div className="col-span-4">Description of Item</div>
          <div className="col-span-2">Quantity</div>
          <div className="col-span-2">Rate</div>
          <div>Amount</div>
        </div>

        {data.products.map((product: any, index: number) => (
          <div
            key={index}
            className="grid grid-cols-12 gap-1 p-2 text-xs border-t border-gray-300"
          >
            <div>{index + 1}</div>
            <div className="col-span-2">{product.sku || "3341"}</div>
            <div className="col-span-4">{product.name}</div>
            <div className="col-span-2">1 Unit</div>
            <div className="col-span-2">৳{product.price.toFixed(2)}</div>
            <div>৳{product.total.toFixed(2)}</div>
          </div>
        ))}
      </div>

      {/* In Words and totals */}
      <div className="flex justify-between mb-4">
        <div className="text-sm">
          <p className="font-semibold">In Words</p>
          <p>(One Hundred Taka Only)</p>
        </div>
        <div className="w-48 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Sub Total:</span>
            <span>৳{data.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery Charge:</span>
            <span>৳{data.shipping.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Net Amount:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Advance:</span>
            <span>৳0.00</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Dues Amount:</span>
            <span>৳{data.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="text-sm mb-4">
        <p>Note: testing ok</p>
      </div>

      <div className="text-right">
        <div className="border-b border-black w-32 ml-auto mb-2"></div>
        <p className="text-sm">Authorized Signature</p>
      </div>

      <div className="text-center mt-4 text-sm">
        <p>www.sarkerit.info</p>
      </div>
    </div>
  );
}

function Style16MultipleTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 max-w-xs mx-auto text-center bg-cyan-100">
      {/* Large BizMation logo */}
      <div className="flex items-center justify-center space-x-3 mb-4">
        <div className="w-12 h-12 bg-cyan-500 rounded flex items-center justify-center text-white text-xl">
          🤖
        </div>
        <span className="text-cyan-600 font-bold text-xl">BizMation</span>
      </div>

      <div className="text-lg font-bold mb-2">#{data.orderNumber}</div>
      <div className="text-sm font-semibold mb-2">{data.customer.name}</div>
      <div className="text-xs mb-2">১ কেজি হোমমেইড হেলদি সেরেলাক x 1 Qty</div>
      <div className="text-sm font-bold">
        COD: ৳{data.total.toFixed(2)} ok ok
      </div>

      <div className="border-t border-dotted border-cyan-400 mt-4 pt-2">
        <div className="w-full h-2 bg-cyan-200"></div>
      </div>
    </div>
  );
}

export function CompactTemplate({ template, settings, data }: any) {
  return <div>Compact Template</div>;
}

function Style22MultipleTemplate({ template, settings, data }: any) {
  const formatCurrency = (amount: number) => `${(amount / 100).toFixed(2)} Tk`;

  return (
    <div className="p-4 bg-white text-black text-xs font-sans max-w-md mx-auto">
      {/* Header with logo and invoice details */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-500 rounded flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M10 2L3 7v11h4v-6h6v6h4V7l-7-5z" />
            </svg>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs">
            <strong>Invoice No :</strong> #{data.orderNumber}
          </div>
          <div className="text-xs">
            <strong>Invoice Date :</strong>{" "}
            {new Date(data.createdAt).toLocaleDateString("en-GB")}
          </div>
          <div className="text-xs">
            <strong>COD:</strong> {formatCurrency(data.grandTotal)}
          </div>
        </div>
      </div>

      {/* Bill To Section */}
      <div className="mb-4">
        <div className="font-semibold text-sm mb-1">Bill To:</div>
        <div className="text-xs">{data.customer.name}</div>
        <div className="text-xs">{data.customer.phone}</div>
        <div className="text-xs">{data.customer.address}</div>
      </div>

      {/* Items Table */}
      <table className="w-full border-collapse border border-gray-300 mb-4 text-xs">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-300 p-1 text-left">SL</th>
            <th className="border border-gray-300 p-1 text-left">Item Name</th>
            <th className="border border-gray-300 p-1 text-center">
              Unit Price
            </th>
            <th className="border border-gray-300 p-1 text-center">Qty</th>
            <th className="border border-gray-300 p-1 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item: any, index: number) => (
            <tr key={index}>
              <td className="border border-gray-300 p-1">{index + 1}</td>
              <td className="border border-gray-300 p-1">{item.name}</td>
              <td className="border border-gray-300 p-1 text-center">
                {formatCurrency(item.price)}
              </td>
              <td className="border border-gray-300 p-1 text-center">
                {item.quantity}
              </td>
              <td className="border border-gray-300 p-1 text-right">
                {formatCurrency(item.price * item.quantity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Contact Info and Totals */}
      <div className="flex justify-between items-end">
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-1">
            <span>📧</span>
            <span>sarkerfood@gmail.com</span>
          </div>
          <div className="flex items-center gap-1">
            <span>🌐</span>
            <span>test.me</span>
          </div>
          <div className="flex items-center gap-1">
            <span>📍</span>
            <span>Uttara-11, Dhaka, Bangladesh</span>
          </div>
        </div>
        <div className="text-right text-xs space-y-1">
          <div>
            <strong>Sub Total</strong> {formatCurrency(data.subtotal)}
          </div>
          <div>
            <strong>Delivery Fee</strong>{" "}
            {formatCurrency(data.shippingCost || 0)}
          </div>
          <div>
            <strong>Grand Total</strong> {formatCurrency(data.grandTotal)}
          </div>
          <div>
            <strong>Payment</strong> {formatCurrency(data.paidAmount || 0)}
          </div>
          <div className="bg-black text-white px-2 py-1 font-bold">
            <strong>Due</strong>{" "}
            {formatCurrency(data.grandTotal - (data.paidAmount || 0))}
          </div>
        </div>
      </div>

      <div className="text-center mt-4 text-xs">
        <strong>Hotline: 12345678900</strong>
      </div>
    </div>
  );
}

function Style23StickerTemplate({ template, settings, data }: any) {
  const formatCurrency = (amount: number) => `${(amount / 100).toFixed(2)} Tk`;

  return (
    <div className="p-3 bg-white text-black text-sm font-sans max-w-sm mx-auto border">
      {/* Header */}
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="text-gray-500 text-xs">🤖 Bizmation</div>
          <div className="text-xs">01711322139</div>
          <div className="text-xs">bizmation.io</div>
        </div>
        <div className="text-right">
          <div className="bg-black text-white px-8 py-4 font-mono text-lg">
            ||||||||||||||||||||
          </div>
          <div className="text-center font-bold mt-1">5577</div>
        </div>
      </div>

      {/* Dashed separator */}
      <div className="border-t-2 border-dashed border-gray-400 my-3"></div>

      {/* Amount in Bengali */}
      <div className="text-center text-lg font-bold mb-2">
        কন্ডিং: {formatCurrency(data.grandTotal)}
      </div>

      {/* Customer Info in Bengali */}
      <div className="space-y-1 text-sm">
        <div>
          <strong>নাম:</strong> {data.customer.name}
        </div>
        <div>
          <strong>মোবাইল:</strong> {data.customer.phone}
        </div>
        <div>
          <strong>ঠিকানা:</strong> {data.customer.address}
        </div>
      </div>

      {/* Product Info */}
      <div className="mt-3 border-t border-gray-300 pt-2">
        <div className="text-xs text-gray-600 mb-1">নোট: No</div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-6 bg-gray-200 text-xs flex items-center justify-center">
            NO IMAGE AVAILABLE
          </div>
          <div className="flex-1">
            <div className="font-medium">
              {data.items[0]?.name || "Product"}
            </div>
            <div className="text-xs">
              {data.items[0]?.quantity || 1} x{" "}
              {formatCurrency(data.items[0]?.price || data.grandTotal)} ={" "}
              {formatCurrency(
                data.items[0]?.price * data.items[0]?.quantity ||
                  data.grandTotal
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Style24StickerTemplate({ template, settings, data }: any) {
  return (
    <div className="p-4 bg-white text-black text-center font-sans max-w-xs mx-auto">
      {/* BizMation Logo */}
      <div className="flex items-center justify-center gap-2 mb-3">
        <div className="w-8 h-8 bg-cyan-400 rounded flex items-center justify-center">
          <span className="text-white text-sm">🤖</span>
        </div>
        <span className="text-cyan-500 font-bold text-lg">BizMation</span>
      </div>

      {/* Order Number */}
      <div className="text-xl font-bold mb-2">#{data.orderNumber}</div>

      {/* Customer Name */}
      <div className="text-lg font-semibold mb-2">{data.customer.name}</div>

      {/* Product Info in Bengali */}
      <div className="text-sm mb-2">
        {data.items[0]?.name || "Product"} x {data.items[0]?.quantity || 1}{" "}
        <strong>Qty</strong>
      </div>

      {/* Courier Info */}
      <div className="text-sm font-medium">
        Pathao: {data.courier?.trackingNumber || "123456"}
      </div>
    </div>
  );
}
