import mongoose, { Schema } from "mongoose";
import { InvoiceSettingsModel } from "@/features/admin/invoice/schema/invoiceSettingsSchema";

// Invoice ids used to be `Date.now().toString().slice(-6)`. Those six digits
// wrap around every 1,000,000 ms (~16.7 minutes), so different customers'
// orders regularly received the same invoice number. Every order-creation
// path now draws from one atomic MongoDB counter instead, which stays unique
// across concurrent requests and multiple app replicas.

interface ICounter {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { versionKey: false, collection: "counters" },
);

export const CounterModel =
  (mongoose.models.Counter as mongoose.Model<ICounter>) ||
  mongoose.model<ICounter>("Counter", counterSchema);

const INVOICE_COUNTER_KEY = "order_invoice";

// Legacy ids are at most 6 digits, so starting the sequence above 999999
// guarantees a new id can never equal an existing legacy one.
export const INVOICE_SEQUENCE_BASE = 1_000_000;

export function formatInvoiceId(sequence: number, prefix?: string): string {
  const number = String(INVOICE_SEQUENCE_BASE + sequence);
  const cleanPrefix = prefix?.trim();
  return cleanPrefix ? `${cleanPrefix}-${number}` : number;
}

async function getOrderPrefix(): Promise<string> {
  try {
    const invoiceSettings = await InvoiceSettingsModel.findOne()
      .select("order_prefix")
      .lean<{ order_prefix?: string }>();
    return invoiceSettings?.order_prefix || "";
  } catch (error) {
    console.error("Error fetching invoice settings:", error);
    return "";
  }
}

/**
 * Returns the next unique invoice id, e.g. `HG-1000001`.
 * Uses the configured order prefix unless `prefix` is passed explicitly.
 */
export async function generateInvoiceId(options?: {
  prefix?: string;
}): Promise<string> {
  const [prefix, counter] = await Promise.all([
    options?.prefix !== undefined
      ? Promise.resolve(options.prefix)
      : getOrderPrefix(),
    CounterModel.findOneAndUpdate(
      { _id: INVOICE_COUNTER_KEY },
      { $inc: { seq: 1 } },
      { upsert: true, new: true },
    ).lean<ICounter>(),
  ]);

  return formatInvoiceId(counter!.seq, prefix);
}
