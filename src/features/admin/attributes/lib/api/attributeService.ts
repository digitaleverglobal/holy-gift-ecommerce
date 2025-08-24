import api from "@/lib/api";
import {
  Attribute,
  AttributeItem,
  CreateAttributeData,
  CreateAttributeItemData,
  UpdateAttributeData,
  UpdateAttributeItemData,
} from "../../types/attribute.types";

export const createAttribute = async (
  data: CreateAttributeData
): Promise<{ success: boolean; data: Attribute }> => {
  const response = await api.post("/attribute", data);
  return response.data;
};

export const updateAttribute = async (
  id: string,
  data: UpdateAttributeData
): Promise<{ success: boolean; data: Attribute }> => {
  const response = await api.put(`/attribute/${id}`, data);
  return response.data;
};

export const deleteAttribute = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/attribute/${id}`);
  return response.data;
};

export const createAttributeItem = async (
  data: CreateAttributeItemData
): Promise<{ success: boolean; data: AttributeItem }> => {
  const response = await api.post("/attribute-item", data);
  return response.data;
};

export const updateAttributeItem = async (
  id: string,
  data: UpdateAttributeItemData
): Promise<{ success: boolean; data: AttributeItem }> => {
  const response = await api.put(`/attribute-item/${id}`, data);
  return response.data;
};

export const deleteAttributeItemById = async (
  id: string
): Promise<{ success: boolean }> => {
  console.log("ID: ", id);
  const response = await api.delete(`/attribute-item/${id}`);
  return response.data;
};
