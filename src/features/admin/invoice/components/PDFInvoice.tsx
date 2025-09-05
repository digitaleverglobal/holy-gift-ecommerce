import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { sampleInvoiceData } from "../lib/invoice-data";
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

// Convert template size to [width, height] in points (1mm = 2.83465 points)

const getPageSize = (size: string | undefined) => {
  const mmToPoints = (mm: number) => mm * 2.83465;
  const inchToPoints = (inch: number) => inch * 72;

  switch (size) {
    case "A4":
      return "A4";
    case "A5":
      return "A5";
    case "A5 Landscape":
      return [mmToPoints(210), mmToPoints(148)];
    case "80mm":
      return [mmToPoints(80), mmToPoints(297)];
    case "58mm":
      return [mmToPoints(58), mmToPoints(297)];
    case '4x6"':
      return [inchToPoints(4), inchToPoints(6)];
    case '3x4"':
      return [inchToPoints(3), inchToPoints(4)];
    case '2x3"':
      return [inchToPoints(2), inchToPoints(3)];
    case '4x2"':
      return [inchToPoints(4), inchToPoints(2)];
    case '2x1"':
      return [inchToPoints(2), inchToPoints(1)];
    case '3x2"':
      return [inchToPoints(3), inchToPoints(2)];
    case '2x2"':
      return [inchToPoints(2), inchToPoints(2)];
    case '4x3"':
      return [inchToPoints(4), inchToPoints(3)];
    case '3x1"':
      return [inchToPoints(3), inchToPoints(1)];
    case '3x3"':
      return [inchToPoints(3), inchToPoints(3)];
    default:
      return "A4";
  }
};

type TextAlign = "left" | "center" | "right";
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    fontFamily: "Helvetica",
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
  },
  section: {
    marginBottom: 20,
  },
  bold: {
    fontWeight: "bold",
  },
  textRight: {
    textAlign: "right",
  },
  textCenter: {
    textAlign: "center",
  },
  tableRow: {
    flexDirection: "row",
  },
  cell: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    padding: 5,
  },
  posPage: {
    padding: 15,
    fontSize: 10,
    fontFamily: "Courier",
  },
  stickerBorder: {
    borderWidth: 2,
    borderColor: "#9ca3af",
    padding: 10,
  },
  courierBg: {
    backgroundColor: "#f3f4f6",
    padding: 10,
    borderRadius: 4,
    marginBottom: 15,
  },
  compact: {
    fontSize: 10,
  },
  dashedBorder: {
    borderTopWidth: 1,
    borderColor: "#4b5563",
    borderStyle: "solid", // @react-pdf/renderer does not support 'dashed', simulate with styling
    marginVertical: 5,
    paddingTop: 5,
  },
});

interface PDFInvoiceProps {
  template: any;
  settings: any;
  orderData?: typeof sampleInvoiceData;
}

export default function PDFInvoice({
  template,
  settings,
  orderData,
}: PDFInvoiceProps) {
  const data = orderData ?? sampleInvoiceData;
  const pageSize = getPageSize(template?.size);

  const renderPDFTemplate = () => {
    if (!template || !settings) {
      return <Text>Error: Missing template or settings</Text>;
    }

    switch (template.type) {
      case "pos":
        return (
          <PDFPOSTemplate template={template} settings={settings} data={data} />
        );
      case "sticker":
        return (
          <PDFStickerTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "multiple":
        return (
          <PDFMultipleTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "courier":
        return (
          <PDFCourierTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      case "compact":
        return (
          <PDFCompactTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
      default:
        return (
          <PDFStandardTemplate
            template={template}
            settings={settings}
            data={data}
          />
        );
    }
  };

  return (
    <Document>
      <Page size={pageSize as any} style={styles.page}>
        {renderPDFTemplate()}
      </Page>
      {settings.print_double && (
        <Page size={pageSize as any} style={styles.page}>
          {renderPDFTemplate()}
        </Page>
      )}
    </Document>
  );
}

function PDFStandardTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoice_color || "#000000";
  const hasSKU = settings.show_product_sku ?? false;
  const columnWidths = hasSKU ? [200, 80, 50, 75, 75] : [280, 50, 75, 75];
  const alignments = hasSKU
    ? ["left", "center", "center", "right", "right"]
    : ["left", "center", "right", "right"];
  const headBg = hexToRgba(invoiceColor, 0.125);

  let colIndex = 0;

  return (
    <View style={{ color: invoiceColor }}>
      <View style={[styles.header, { borderBottomColor: invoiceColor }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            {settings.enable_logo && (
              <View
                style={{
                  width: 60,
                  height: 60,
                  backgroundColor: "#e5e7eb",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Text style={{ fontSize: 8, color: "#6b7280" }}>LOGO</Text>
              </View>
            )}
            <Text
              style={{
                fontSize: 24,
                fontWeight: "bold",
                color: invoiceColor,
              }}
            >
              {settings.header_text || "INVOICE"}
            </Text>
            {settings.show_invoice_serial && (
              <Text style={{ fontSize: 10, color: "#4b5563" }}>
                Invoice #{data.invoiceNumber}
              </Text>
            )}
          </View>
          <View style={styles.textRight}>
            <Text style={{ fontSize: 16, fontWeight: "bold" }}>
              {data.company.name}
            </Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.company.address}
            </Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.company.phone}
            </Text>
          </View>
        </View>
      </View>

      {!settings.hide_customer_address && (
        <View style={[styles.section, { flexDirection: "row" }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.bold, { marginBottom: 5 }]}>Bill To:</Text>
            <Text style={styles.bold}>{data.customer.name}</Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.customer.address}
            </Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.customer.phone}
            </Text>
          </View>
          <View style={{ flex: 1, ...styles.textRight }}>
            <Text>
              <Text style={styles.bold}>Order Date:</Text>{" "}
              {new Date(data.orderDate).toLocaleDateString()}
            </Text>
            <Text>
              <Text style={styles.bold}>Order #:</Text> {data.orderNumber}
            </Text>
            {settings.enable_courier_name && (
              <Text>
                <Text style={styles.bold}>Courier:</Text> Express Delivery
              </Text>
            )}
          </View>
        </View>
      )}

      {settings.show_product_info && (
        <View style={styles.section}>
          <View style={[styles.tableRow, { backgroundColor: headBg }]}>
            <View
              style={[
                {
                  width: columnWidths[colIndex],
                  textAlign: alignments[colIndex++] as TextAlign,
                },
                styles.cell,
              ]}
            >
              <Text>Item</Text>
            </View>
            {hasSKU && (
              <View
                style={[
                  {
                    width: columnWidths[colIndex],
                    textAlign: alignments[colIndex++] as TextAlign,
                  },
                  styles.cell,
                ]}
              >
                <Text>SKU</Text>
              </View>
            )}
            <View
              style={[
                {
                  width: columnWidths[colIndex],
                  textAlign: alignments[colIndex++] as TextAlign,
                },
                styles.cell,
              ]}
            >
              <Text>Qty</Text>
            </View>
            <View
              style={[
                {
                  width: columnWidths[colIndex],
                  textAlign: alignments[colIndex++] as TextAlign,
                },
                styles.cell,
              ]}
            >
              <Text>Price</Text>
            </View>
            <View
              style={[
                {
                  width: columnWidths[colIndex],
                  textAlign: alignments[colIndex++] as TextAlign,
                },
                styles.cell,
              ]}
            >
              <Text>Total</Text>
            </View>
          </View>
          {data.products.map((product: any, index: number) => {
            let bodyColIndex = 0;
            return (
              <View key={index} style={styles.tableRow}>
                <View
                  style={[
                    {
                      width: columnWidths[bodyColIndex],
                      textAlign: alignments[bodyColIndex++] as TextAlign,
                    },
                    styles.cell,
                  ]}
                >
                  <Text>{product.name}</Text>
                </View>
                {hasSKU && (
                  <View
                    style={[
                      {
                        width: columnWidths[bodyColIndex],
                        textAlign: alignments[bodyColIndex++] as TextAlign,
                      },
                      styles.cell,
                    ]}
                  >
                    <Text>{product.sku}</Text>
                  </View>
                )}
                <View
                  style={[
                    {
                      width: columnWidths[bodyColIndex],
                      textAlign: alignments[bodyColIndex++] as TextAlign,
                    },
                    styles.cell,
                  ]}
                >
                  <Text>{product.quantity}</Text>
                </View>
                <View
                  style={[
                    {
                      width: columnWidths[bodyColIndex],
                      textAlign: alignments[bodyColIndex++] as TextAlign,
                    },
                    styles.cell,
                  ]}
                >
                  <Text>${product.price.toFixed(2)}</Text>
                </View>
                <View
                  style={[
                    {
                      width: columnWidths[bodyColIndex],
                      textAlign: alignments[bodyColIndex++] as TextAlign,
                    },
                    styles.cell,
                  ]}
                >
                  <Text>${product.total.toFixed(2)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={[styles.section, { alignItems: "flex-end" }]}>
        <View style={{ width: 180 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 2,
            }}
          >
            <Text>Subtotal:</Text>
            <Text>${data.subtotal.toFixed(2)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 2,
            }}
          >
            <Text>Tax:</Text>
            <Text>${data.tax.toFixed(2)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 2,
            }}
          >
            <Text>Shipping:</Text>
            <Text>${data.shipping.toFixed(2)}</Text>
          </View>
          {data.discount > 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 2,
                color: "green",
              }}
            >
              <Text>Discount:</Text>
              <Text>-${data.discount.toFixed(2)}</Text>
            </View>
          )}
          <View style={{ borderTopWidth: 1, paddingTop: 5, marginTop: 5 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                fontSize: 14,
                fontWeight: "bold",
              }}
            >
              <Text>Total:</Text>
              <Text>${data.total.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        {settings.show_delivery_note && data.notes.delivery && (
          <View style={{ marginBottom: 10 }}>
            <Text style={styles.bold}>Delivery Instructions:</Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.notes.delivery}
            </Text>
          </View>
        )}
        {settings.show_packing_note && data.notes.packing && (
          <View>
            <Text style={styles.bold}>Packing Notes:</Text>
            <Text style={{ fontSize: 10, color: "#4b5563" }}>
              {data.notes.packing}
            </Text>
          </View>
        )}
      </View>

      {settings.enable_barcode && (
        <View style={[styles.section, styles.textCenter]}>
          <View style={{ width: 170 }}>
            <View
              style={{
                backgroundColor: "black",
                height: 40,
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 5,
              }}
            >
              <Text style={{ color: "white", fontSize: 8 }}>BARCODE</Text>
            </View>
            {settings.enable_barcode_number && (
              <Text style={{ fontSize: 8, color: "#4b5563" }}>
                {data.barcode}
              </Text>
            )}
          </View>
        </View>
      )}

      {settings.footer_text && (
        <View
          style={{
            borderTopWidth: 1,
            paddingTop: 15,
            ...styles.textCenter,
            fontSize: 10,
            color: "#4b5563",
          }}
        >
          <Text>{settings.footer_text}</Text>
        </View>
      )}
    </View>
  );
}

function PDFPOSTemplate({ template, settings, data }: any) {
  return (
    <View style={{ maxWidth: 200, fontFamily: "Courier", fontSize: 10 }}>
      <View style={[styles.textCenter, { marginBottom: 15 }]}>
        <Text style={styles.bold}>{data.company.name.toUpperCase()}</Text>
        <Text style={{ fontSize: 8 }}>
          {data.company.address.replace("\n", ", ")}
        </Text>
        <Text style={{ fontSize: 8 }}>{data.company.phone}</Text>
        <View style={styles.dashedBorder}>
          <Text style={styles.bold}>RECEIPT</Text>
          <Text style={{ fontSize: 8 }}>#{data.orderNumber}</Text>
        </View>
      </View>

      <View style={{ marginBottom: 15 }}>
        {data.products.map((product: any, index: number) => (
          <View key={index}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 8 }}>{product.name}</Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                fontSize: 8,
              }}
            >
              <Text>
                {product.quantity} x ${product.price.toFixed(2)}
              </Text>
              <Text>${product.total.toFixed(2)}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.dashedBorder}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            fontSize: 8,
          }}
        >
          <Text>Subtotal:</Text>
          <Text>${data.subtotal.toFixed(2)}</Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            fontSize: 8,
          }}
        >
          <Text>Tax:</Text>
          <Text>${data.tax.toFixed(2)}</Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            ...styles.bold,
          }}
        >
          <Text>TOTAL:</Text>
          <Text>${data.total.toFixed(2)}</Text>
        </View>
      </View>

      <View style={[styles.textCenter, { marginTop: 15, fontSize: 8 }]}>
        <Text>Thank you for your business!</Text>
        <Text>{new Date().toLocaleDateString()}</Text>
      </View>
    </View>
  );
}

function PDFStickerTemplate({ template, settings, data }: any) {
  return (
    <View style={{ maxWidth: 300 }}>
      <View style={[styles.stickerBorder, styles.textCenter]}>
        <Text style={[styles.bold, { fontSize: 10, marginBottom: 5 }]}>
          {template.name.includes("Express")
            ? "EXPRESS DELIVERY"
            : "SHIPPING LABEL"}
        </Text>
        <View style={{ fontSize: 8, marginBottom: 5 }}>
          <Text style={styles.bold}>{data.customer.name}</Text>
          <Text style={{ color: "#4b5563" }}>{data.customer.address}</Text>
          <Text style={{ fontFamily: "Courier" }}>{data.orderNumber}</Text>
        </View>
        {settings.enable_barcode && (
          <View
            style={{
              backgroundColor: "black",
              height: 20,
              width: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: "white", fontSize: 8 }}>
              ||||| ||| ||||||
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function PDFMultipleTemplate({ template, settings, data }: any) {
  return (
    <View>
      <View style={{ borderWidth: 1, padding: 10, marginBottom: 15 }}>
        <PDFStandardTemplate
          template={template}
          settings={settings}
          data={data}
        />
      </View>
      <View style={{ borderWidth: 1, padding: 10 }}>
        <PDFStandardTemplate
          template={template}
          settings={settings}
          data={data}
        />
      </View>
    </View>
  );
}

function PDFCourierTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoice_color || "#000000";

  return (
    <View style={{ maxWidth: 400 }}>
      <View style={[styles.textCenter, { marginBottom: 15 }]}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "bold",
            color: invoiceColor,
          }}
        >
          COURIER DELIVERY
        </Text>
        <Text style={{ fontSize: 10, color: "#4b5563" }}>
          Package Delivery Instructions
        </Text>
      </View>

      <View style={[styles.section, { flexDirection: "row" }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bold}>From:</Text>
          <Text>{data.company.name}</Text>
          <Text style={{ fontSize: 8, color: "#4b5563" }}>
            {data.company.address}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bold}>To:</Text>
          <Text>{data.customer.name}</Text>
          <Text style={{ fontSize: 8, color: "#4b5563" }}>
            {data.customer.address}
          </Text>
        </View>
      </View>

      <View style={styles.courierBg}>
        <Text style={{ fontSize: 10 }}>
          <Text style={styles.bold}>Order #:</Text> {data.orderNumber}
        </Text>
        <Text style={{ fontSize: 10 }}>
          <Text style={styles.bold}>Items:</Text> {data.products.length} items
        </Text>
        <Text style={{ fontSize: 10 }}>
          <Text style={styles.bold}>COD Amount:</Text> ${data.total.toFixed(2)}
        </Text>
      </View>

      {settings.enable_barcode && (
        <View style={styles.textCenter}>
          <View
            style={{
              backgroundColor: "black",
              height: 30,
              width: "100%",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 5,
            }}
          >
            <Text style={{ color: "white", fontSize: 8 }}>
              |||||| |||| |||||| ||||
            </Text>
          </View>
          <Text style={{ fontSize: 8, color: "#4b5563" }}>{data.barcode}</Text>
        </View>
      )}
    </View>
  );
}

function PDFCompactTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoice_color || "#000000";

  return (
    <View style={{ maxWidth: 300, fontSize: 10 }}>
      <View style={[styles.textCenter, { marginBottom: 10 }]}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "bold",
            color: invoiceColor,
          }}
        >
          INVOICE
        </Text>
        <Text style={{ fontSize: 8 }}>#{data.invoiceNumber}</Text>
      </View>

      <View style={{ marginBottom: 15 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.bold}>Customer:</Text>
          <Text>{data.customer.name}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.bold}>Order:</Text>
          <Text>{data.orderNumber}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.bold}>Date:</Text>
          <Text>{new Date(data.orderDate).toLocaleDateString()}</Text>
        </View>
      </View>

      <View
        style={{
          borderTopWidth: 1,
          borderBottomWidth: 1,
          paddingVertical: 5,
          marginBottom: 5,
        }}
      >
        {data.products.map((product: any, index: number) => (
          <View
            key={index}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              fontSize: 8,
              marginBottom: 2,
            }}
          >
            <Text>
              {product.quantity}x {product.name}
            </Text>
            <Text>${product.total.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.textRight}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            ...styles.bold,
          }}
        >
          <Text>Total:</Text>
          <Text>${data.total.toFixed(2)}</Text>
        </View>
      </View>

      {settings.footer_text && (
        <View
          style={{
            marginTop: 10,
            ...styles.textCenter,
            fontSize: 8,
            color: "#4b5563",
          }}
        >
          <Text>{settings.footer_text}</Text>
        </View>
      )}
    </View>
  );
}
