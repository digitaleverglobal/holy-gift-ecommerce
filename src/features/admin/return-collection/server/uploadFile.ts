// "use server";
// import { connectToDatabase } from "@/database/db";
// import { IncomingForm } from "formidable";
// import fs from "fs";
// import * as XLSX from "xlsx";

// export const uploadFile = async (file: File) => {
//   await connectToDatabase();

//   try {
//     const form = new IncomingForm({ keepExtensions: true });
//     const data: any = await new Promise((resolve, reject) => {
//       form.parse(req as any, (err, fields, files) => {
//         if (err) reject(err);
//         else resolve({ fields, files });
//       });
//     });

//     const file = data.files?.file?.[0] || data.files?.file;
//     if (!file || !file.filepath)
//       return NextResponse.json({ success: false, message: "No file uploaded" });

//     // Read Excel file
//     const workbook = XLSX.readFile(file.filepath);
//     const sheetName = workbook.SheetNames[0];
//     const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

//     const results = { updated: 0, notFound: [] as string[] };

//     for (const row of rows as any[]) {
//       const invoice = row["Invoice"];
//       const codAmount = Number(row["COD Amount"]) || 0;
//       const status = String(row["Delivery Status"] || "").toLowerCase();

//       if (!invoice) continue;

//       const order = await OrderModel.findOne({ invoice_id: invoice });
//       if (!order) {
//         results.notFound.push(invoice);
//         continue;
//       }

//       if (
//         status.includes("cancelled") ||
//         status.includes("returned") ||
//         status.includes("partially delivered")
//       ) {
//         order.order_status = "returned";
//         order.return_amount = codAmount;
//         order.return_note = Auto-imported from courier sheet on ${new Date().toISOString()};
//         order.return_processed_at = new Date();
//         await order.save();
//         results.updated++;
//       }
//     }

//     // Delete temp file
//     fs.unlinkSync(file.filepath);

//     return NextResponse.json({
//       success: true,
//       message: "Return import completed",
//       results,
//     });
//   } catch (error: any) {
//     console.error("Import failed:", error);
//     return NextResponse.json(
//       { success: false, message: "Failed to import return list", error },
//       { status: 500 }
//     );
//   }
// };
