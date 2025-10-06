export interface ISmsTemplate {
  _id?: string;
  key: string;
  title?: string;
  type?: string;
  content: string;
  enabled: boolean;
  usage_count?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateSmsTemplateData {
  key: string;
  title?: string;
  type?: string;
  content: string;
  enabled?: boolean;
}

export interface IUpdateSmsTemplateData {
  title?: string;
  type?: string;
  content?: string;
  enabled?: boolean;
}

/**
 * Complete list of all available template variables with proper typing
 * This provides full autocomplete and type safety when using variables
 */
export interface TemplateVariables {
  // Customer Information
  customer_name?: string;
  email?: string;
  phone?: string;

  // Invoice/Order Information
  invoice_id?: string;
  invoice_number?: string;
  reference_no?: string;
  order_id?: string;
  order_number?: string;
  invoice_due?: string | number;
  invoice_paid?: string | number;
  total_amount?: string | number;
  payment_status?: string;

  // Order Items (can be array or formatted string)
  order_items?:
    | string
    | Array<{
        name: string;
        quantity: number;
        price: number;
      }>;

  // Courier/Delivery Information
  courier_invoice?: string;
  courier_tracking?: string;
  courier_name?: string;
  delivery_address?: string;
  estimated_delivery?: string;

  // Business Information
  business_name?: string;
  support_number?: string;
  website?: string;

  // Authentication & Login
  login_time?: string;
  device_info?: string;
  ip_address?: string;
  verification_code?: string;

  // Dates & Times
  date?: string;
  time?: string;
  created_at?: string;
  updated_at?: string;

  // General Purpose
  message?: string;
  description?: string;
  status?: string;
  amount?: string | number;
  quantity?: string | number;

  // User/Account Information
  user_name?: string;
  first_name?: string;
  last_name?: string;
  account_status?: string;

  // Payment Information
  payment_method?: string;
  transaction_id?: string;
  payment_date?: string;

  // Additional flexible fields
  [key: string]: string | number | Array<any> | undefined;
}

/**
 * Enhanced SendSMS parameters with proper type safety for variables
 */
export interface SendSMSParams {
  templateKey?: string; // Optional when customMessage is provided
  phoneNumber?: string | string[]; // Optional - uses config.receive_sms_number if not provided
  variables?: TemplateVariables; // Now provides full autocomplete and type safety
  customMessage?: string;
}

export interface SMSResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string | any;
}
