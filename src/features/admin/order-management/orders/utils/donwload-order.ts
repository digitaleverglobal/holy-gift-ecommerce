// Add this import at the top

// Add this interface for PDF data structure
interface PdfTableData {
  serialNo: number;
  title: string;
  image: string;
  available_quantity: number;
  order_quantity: number;
  amount: string;
  discount: string;
  after_discount: string;
}

// Inside the PrintOrders component, add the handlePrint function:

