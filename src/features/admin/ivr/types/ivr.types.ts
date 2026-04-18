// IVR Call Status Types
export type IVRCallStatus =
  | "initiated"
  | "answered"
  | "no_answer"
  | "failed"
  | "busy"
  | "completed";

// IVR Call Log Interface
export interface IVRCall {
  id: string;
  unique_id: string;
  order_id: string;
  customer_phone: string;
  customer_name?: string;
  call_status: IVRCallStatus;
  digit_pressed?: string;
  order_status_before?: string;
  order_status_after?: string;
  call_time?: Date;
  text_sent: string;
  language: string;
  processed: boolean;
  created_at: Date;
  updated_at: Date;
}

// IVR Template Variables Interface
export interface IVRTemplateVariables {
  customer_name?: string;
  invoice_id?: string;
  order_amount?: string | number;
}

// IVR Configuration Interface
export interface IVRConfig {
  enabled: boolean;
  api_key: string;
  sender_number: string;
  default_language: "bn" | "en";
  confirm_text_bn: string;
  confirm_text_en: string;
  cancel_text_bn?: string;
  cancel_text_en?: string;
}

// IVR API Response Types
export interface IVRCallResponse {
  status: string;
  unique_id: string;
  details?: {
    from: string;
    to: string;
    language: string;
    voice: string;
    text_length: number;
  };
  error?: string;
}

export interface IVRCallLogEntry {
  unique_id: string;
  src: string;
  dst: string;
  status: string;
  calltime: string;
  text: string;
  billsec: number;
  digit_pressed: string | null;
  ip_address: string;
}

export interface IVRCallLogsResponse {
  status: string;
  total: number;
  data: IVRCallLogEntry[];
}

// IVR Statistics Interface
export interface IVRStats {
  total_calls: number;
  answered: number;
  no_answer: number;
  failed: number;
  confirmed: number; // Pressed 1
  cancelled: number; // Pressed 0
  pending_processing: number;
}

// IVR Send Call Request
export interface IVRSendCallRequest {
  order_ids: string[];
}

// IVR Send Call Response
export interface IVRSendCallResponse {
  success: boolean;
  total: number;
  succeeded: number;
  failed: number;
  results: Array<{
    order_id: string;
    phone: string;
    success: boolean;
    unique_id?: string;
    error?: string;
  }>;
}

// IVR Process Responses Response
export interface IVRProcessResponsesResponse {
  success: boolean;
  processed: number;
  confirmed: number;
  cancelled: number;
  skipped: number;
  errors: number;
  details: Array<{
    order_id: string;
    action: string;
    success: boolean;
    error?: string;
  }>;
}
