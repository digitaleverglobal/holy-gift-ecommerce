import api from "@/lib/api";
import {
  ICreateSmsTemplateData,
  ISmsTemplate,
  IUpdateSmsTemplateData,
} from "../../types/smsTemplate.types";

// Create new template
export const createSmsTemplate = async (
  data: ICreateSmsTemplateData
): Promise<ISmsTemplate> => {
  const response = await api.post("/sms-templates", data);
  return response.data;
};

// Update template
export const updateSmsTemplate = async (
  id: string,
  data: IUpdateSmsTemplateData
): Promise<ISmsTemplate> => {
  const response = await api.put(`/sms-templates/${id}`, data);
  return response.data;
};

// Delete template
export const deleteSmsTemplate = async (id: string): Promise<void> => {
  await api.delete(`/sms-templates/${id}`);
};
