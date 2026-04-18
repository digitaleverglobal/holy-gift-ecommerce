import api from "@/lib/api";

export const updateSMSConfig = async (data: any) => {
  const response = await api.put(`/sms-config`, data);
  return response.data;
};
