export type SupportCategory = {
  _id: string;
  category_name: string;
  description: string;
  status: "active" | "inactive";
};
export interface CreateSupportTicketData {
  support_category: string;
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments?: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
}
