export interface Permission {
  id: string;
  name: string;
  description: string;
  module: string;
}

export interface Role {
  role_name: string;
  permissions: string[];
  status: "active" | "inactive";
}
export interface IUpdateRole {
  role_id: string;
  role_name: string;
  permissions: string[];
  status: "active" | "inactive";
}

export interface MenuPermission {
  id: string;
  name: string;
  icon: string;
  permissions: Permission[];
}
