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
