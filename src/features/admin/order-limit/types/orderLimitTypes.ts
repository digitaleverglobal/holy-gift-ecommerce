export interface IOrderLimiterSettings {
  enable_order_limiter: boolean;

  // Time Settings
  time_limit_minutes: number;
  maximum_orders: number;

  // Check Methods
  check_by_device_id: boolean;
  check_by_ip_address: boolean;
  check_by_phone_number: boolean;

  // Fraud Protection
  enable_success_rate_blocking: boolean;
  minimum_success_rate: number;
  success_rate_failure_message: string;

  // Order Notice Message
  custom_message: string;

  // Metadata
  created_at?: Date;
  updated_at?: Date;
}
