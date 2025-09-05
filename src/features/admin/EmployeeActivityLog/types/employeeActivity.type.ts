export type IEmployeeActivityLog = {
  _id: string;
  user_id: {
    _id: string;
    email: string;
    name: string;
    image?: string;
  };
  role: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  ip_address: string;
  user_agent: string;
  device_info: {
    type: string;
    brand?: string;
    model?: string;
  };
  location_info?: {
    city?: string;
    country?: string;
  };
  status: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
};
export type Employee = {
  _id: string;
  email: string;
  name: string;
  role: string;
  image?: string;
};

export type ActivityLogsResponse = {
  logs: IEmployeeActivityLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    admin_id: string | null;
    start_date: string | null;
    end_date: string | null;
  };
};

export type EmployeesResponse = {
  users: Employee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
