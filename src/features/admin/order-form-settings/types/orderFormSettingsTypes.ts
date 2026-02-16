export interface IOrderFormSettings {
  _id?: string;

  // District field settings
  show_district: boolean;
  district_required: boolean;

  // Thana field settings
  show_thana: boolean;
  thana_required: boolean;

  // Email field settings
  show_email: boolean;
  email_required: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export interface IOrderFormSettingsResponse {
  success: boolean;
  data?: IOrderFormSettings;
  message: string;
}
