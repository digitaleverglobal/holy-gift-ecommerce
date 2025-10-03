import api from "@/lib/api";
import { IUpdateRole, Role } from "../types/roles";
import { IRole } from "../types/role.types";

export const getRoleById = async (
  id: string
): Promise<{ success: boolean; data: Role }> => {
  const response = await api.get(`/roles/${id}`);
  return response.data;
};

export const createRole = async (
  data: Role
): Promise<{ success: boolean; data: Role }> => {
  const response = await api.post("/roles", data);
  return response.data;
};

export const updateRole = async (
  id: string,
  data: IUpdateRole
): Promise<{ success: boolean; data: Role }> => {
  const response = await api.put(`/roles/${id}`, data);
  return response.data;
};

export const deleteRole = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/roles/${id}`);
  return response.data;
};

export const toggleRoleStatus = async (
  id: string,
  status: "active" | "inactive"
): Promise<{ success: boolean; data: Role; message: string }> => {
  const response = await api.put(`/roles/${id}`, { status });
  return response.data;
};
