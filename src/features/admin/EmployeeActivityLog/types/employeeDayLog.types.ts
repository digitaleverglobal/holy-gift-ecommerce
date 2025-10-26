export interface IEmployeeDaySession {
  sessionId: string;
  loginTime: string;
  logoutTime: string | null;
  duration: number; // in minutes
  status: "active" | "completed" | "incomplete";
  ipAddress: string;
  userAgent: string;
  deviceInfo: {
    type: string;
    brand?: string;
    model?: string;
  };
  locationInfo?: {
    city?: string;
    country?: string;
  };
}

export interface IEmployeeDayLogSummary {
  employee: {
    _id: string;
    name: string;
    email: string;
    role: string;
    image?: string;
  };
  date: string;
  totalWorkingMinutes: number;
  totalSessions: number;
  firstLoginTime: string | null;
  lastLogoutTime: string | null;
  sessions: IEmployeeDaySession[];
  isCurrentlyActive: boolean;
  stats: {
    totalLogins: number;
    totalLogouts: number;
    averageSessionDuration: number;
    longestSessionDuration: number;
    shortestSessionDuration: number;
  };
}

export interface IEmployeeDayLogResponse {
  success: boolean;
  data: IEmployeeDayLogSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    admin_id: string | null;
    date: string | null;
    start_date: string | null;
    end_date: string | null;
  };
}
