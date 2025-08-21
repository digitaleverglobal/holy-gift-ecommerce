import api from "@/lib/api";

export interface Attribute {
  _id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttributeItem {
  _id: string;
  item_name: string;
  attribute_id: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttributesResponse {
  success: boolean;
  data: {
    attributes: Attribute[];
  };
  timestamp: string;
}

export interface AttributeItemsResponse {
  success: boolean;
  data: {
    attributes: AttributeItem[];
  };
  timestamp: string;
}

export interface CreateAttributeData {
  name: string;
}

export interface UpdateAttributeData {
  name?: string;
}

export interface CreateAttributeItemData {
  item_name: string;
  attribute_id: string;
}

export interface UpdateAttributeItemData {
  item_name?: string;
}

// Attribute APIs
export const getAttributes = async (): Promise<AttributesResponse> => {
  const response = await api.get("/attribute");
  return response.data;
};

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

// Attribute Item APIs
export const getAttributeItems = async (): Promise<AttributeItemsResponse> => {
  const response = await api.get("/attribute-item");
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
