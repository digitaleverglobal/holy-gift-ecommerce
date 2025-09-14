// /models/SmsTemplate.ts
import mongoose from "mongoose";
const SmsTemplateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // e.g. "order_created"
    title: String,
    type: { type: String }, // e.g. "On Create Order"
    content: { type: String, required: true }, // e.g. "Hi {customer_name}, Your order {invoice_id} has successfully placed."
    enabled: { type: Boolean, default: true },
    usage_count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const SmsTemplateModel =
  mongoose.models.SmsTemplate ||
  mongoose.model("SmsTemplate", SmsTemplateSchema);
export default SmsTemplateModel;
