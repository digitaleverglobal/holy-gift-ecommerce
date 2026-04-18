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
      default:
        return (
          <PDFDefaultTemplate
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

function PDFDefaultTemplate({ template, settings, data }: any) {
  const invoiceColor = settings.invoice_color || "#22c55e"; // Green default

  return (
    <View>
      {/* Green logo area */}
      <View style={{ flexDirection: "row", marginBottom: 20 }}>
        <View
          style={{
            width: 40,
            height: 40,
            backgroundColor: "#22c55e",
            marginBottom: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text style={{ color: "white", fontSize: 12, fontWeight: "bold" }}>
            🌲
          </Text>
        </View>
        <View style={{ marginLeft: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: "bold" }}>
            {data.company.name}
          </Text>
          <Text style={{ fontSize: 10 }}>{data.company.phone}</Text>
          <Text style={{ fontSize: 10 }}>{data.company.address}</Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={{ fontSize: 12, fontWeight: "bold" }}>
            Order No: #{data.orderNumber}
          </Text>
          <Text style={{ fontSize: 12, fontWeight: "bold" }}>
            Invoice Date: {new Date(data.orderDate).toLocaleDateString()}
          </Text>
          <Text style={{ fontSize: 12, fontWeight: "bold" }}>
            COD: ৳{data.total.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={{ marginBottom: 15 }}>
        <Text style={{ fontSize: 12, fontWeight: "bold" }}>BILLING TO:</Text>
        <Text style={{ fontSize: 11 }}>{data.customer.name}</Text>
        <Text style={{ fontSize: 10 }}>{data.customer.address}</Text>
        <Text style={{ fontSize: 10 }}>{data.customer.phone}</Text>
      </View>

      <View style={{ backgroundColor: "black", padding: 8, marginBottom: 0 }}>
        <View style={{ flexDirection: "row" }}>
          <Text
            style={{
              color: "white",
              fontSize: 10,
              fontWeight: "bold",
              flex: 3,
            }}
          >
            ITEM NAME
          </Text>
          <Text
            style={{
              color: "white",
              fontSize: 10,
              fontWeight: "bold",
              flex: 1,
              textAlign: "center",
            }}
          >
            PRICE
          </Text>
          <Text
            style={{
              color: "white",
              fontSize: 10,
              fontWeight: "bold",
              flex: 1,
              textAlign: "center",
            }}
          >
            QTY
          </Text>
          <Text
            style={{
              color: "white",
              fontSize: 10,
              fontWeight: "bold",
              flex: 1,
              textAlign: "right",
            }}
          >
            TOTAL
          </Text>
        </View>
      </View>

      {data.products.map((product: any, index: number) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            padding: 8,
            backgroundColor: index % 2 === 0 ? "#f9f9f9" : "white",
            borderBottomWidth: 1,
            borderBottomColor: "#e5e5e5",
          }}
        >
          <Text style={{ fontSize: 10, flex: 3 }}>{product.name}</Text>
          <Text style={{ fontSize: 10, flex: 1, textAlign: "center" }}>
            ৳{product.price.toFixed(2)}
          </Text>
          <Text style={{ fontSize: 10, flex: 1, textAlign: "center" }}>
            {product.quantity}
          </Text>
          <Text style={{ fontSize: 10, flex: 1, textAlign: "right" }}>
            ৳{product.total.toFixed(2)}
          </Text>
        </View>
      ))}

      <View style={{ alignItems: "flex-end", marginTop: 15 }}>
        <View style={{ width: 200 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 5,
            }}
          >
            <Text style={{ fontSize: 11 }}>Product Total:</Text>
            <Text style={{ fontSize: 11 }}>৳{data.subtotal.toFixed(2)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 5,
            }}
          >
            <Text style={{ fontSize: 11 }}>Shipping:</Text>
            <Text style={{ fontSize: 11 }}>৳{data.shipping.toFixed(2)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 5,
            }}
          >
            <Text style={{ fontSize: 11 }}>Payable Amount:</Text>
            <Text style={{ fontSize: 11 }}>৳{data.total.toFixed(2)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 5,
            }}
          >
            <Text style={{ fontSize: 11 }}>Paid:</Text>
            <Text style={{ fontSize: 11 }}>৳0.00</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              backgroundColor: "black",
              padding: 5,
              marginTop: 5,
            }}
          >
            <Text style={{ fontSize: 11, color: "white", fontWeight: "bold" }}>
              Due:
            </Text>
            <Text style={{ fontSize: 11, color: "white", fontWeight: "bold" }}>
              ৳{data.total.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 20 }}>
        <Text style={{ fontSize: 10 }}>SIGNATURE</Text>
        <View
          style={{
            borderBottomWidth: 1,
            borderBottomColor: "black",
            width: 150,
            marginTop: 20,
          }}
        ></View>
      </View>

      <View style={{ flexDirection: "row", marginTop: 15 }}>
        <View
          style={{
            backgroundColor: "black",
            padding: 8,
            flex: 1,
            marginRight: 5,
          }}
        >
          <Text style={{ color: "white", fontSize: 8 }}>
            📧 {data.company.email || "test.me"}
          </Text>
          <Text style={{ color: "white", fontSize: 8 }}>
            📞 {data.company.phone}
          </Text>
        </View>
        <View style={{ backgroundColor: "#ff6b35", padding: 8, flex: 1 }}>
          <Text style={{ color: "white", fontSize: 8, textAlign: "center" }}>
            Bottom Summary Test
          </Text>
        </View>
      </View>
    </View>
  );
}
