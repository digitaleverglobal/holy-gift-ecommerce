import api from "@/lib/api";
import {
  CreateSupplierData,
  GetSuppliersParams,
  Supplier,
  SuppliersResponse,
  SupplierSummaryResponse,
  UpdateSupplierData,
} from "../../types/supplier.types";

// API functions
export const getSuppliers = async (
  params?: GetSuppliersParams
): Promise<SuppliersResponse> => {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.append("page", params.page.toString());
  if (params?.limit) queryParams.append("limit", params.limit.toString());
  if (params?.search) queryParams.append("search", params.search);
  if (params?.has_due !== undefined)
    queryParams.append("has_due", params.has_due.toString());
  if (params?.sort) queryParams.append("sort", params.sort);
  if (params?.order) queryParams.append("order", params.order);

  const response = await api.get(`/suppliers?${queryParams.toString()}`);
  return response.data;
};

export const getSuppliersSummary =
  async (): Promise<SupplierSummaryResponse> => {
    const response = await api.get("/suppliers?summary=true");
    return response.data;
  };

export const getSupplierById = async (
  id: string
): Promise<{ success: boolean; data: Supplier }> => {
  const response = await api.get(`/suppliers/${id}`);
  return response.data;
};

export const createSupplier = async (
  data: CreateSupplierData
): Promise<{ success: boolean; data: Supplier }> => {
  const response = await api.post("/suppliers", data);
  return response.data;
};

export const updateSupplier = async (
  id: string,
  data: UpdateSupplierData
): Promise<{ success: boolean; data: Supplier }> => {
  const response = await api.put(`/suppliers/${id}`, data);
  return response.data;
};

export const deleteSupplier = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/suppliers/${id}`);
  return response.data;
};

export const clearSupplierDue = async (
  id: string
): Promise<{ success: boolean; data: Supplier }> => {
  const response = await api.put(`/suppliers/${id}`, { previous_due: 0 });
  return response.data;
};
