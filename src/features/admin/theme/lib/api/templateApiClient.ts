import api from "@/lib/api";
import { ITemplateSelection } from "../../types/templateSelection.type";

export const updateTemplateSelection = async (data: {
  template_number: 1 | 2;
}): Promise<{ success: boolean; data: ITemplateSelection }> => {
  const response = await api.put("/template-selection", data);
  return response.data;
};
