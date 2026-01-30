export interface DeliveryCharge {
  _id: string;
  location: string;
  amount: number;
}

export interface PaymentGateway {
  type: string;
  title: string;
  description?: string;
  status?: string;
  charge_option?: string;
  percentage_value?: number;
  fixed_amount?: number;
}
