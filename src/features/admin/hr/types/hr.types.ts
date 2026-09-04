export const SESSION_STATUSES = [
  "active",
  "paused",
  "on_break",
  "completed",
  "incomplete",
] as const;
export type EmployeeSessionStatus = (typeof SESSION_STATUSES)[number];
export const BREAK_TYPES = ["break", "pause", "idle"] as const;
export type BreakType = (typeof BREAK_TYPES)[number];

export interface IBreakSession {
  _id?: string;
  break_type: BreakType;
  start_time: Date;
  end_time: Date | null;
  duration: number;
  reason?: string;
  auto_created?: boolean;
}
export interface IEmployeeSession {
  _id: string;
  admin_id: unknown;
  day_key: string;
  timezone: string;
  login_time: Date;
  logout_time: Date | null;
  last_heartbeat_at: Date;
  status: EmployeeSessionStatus;
  active_lock?: string;
  total_work_duration: number;
  total_break_duration: number;
  total_idle_duration: number;
  ip_address: string;
  user_agent: string;
  device_info: { type: string; brand?: string; model?: string };
  break_sessions: IBreakSession[];
  notes?: string;
  created_at: Date;
  updated_at: Date;
}
export interface IHRSettings {
  _id?: string;
  timezone: string;
  max_break_time: number;
  max_breaks_per_day: number;
  min_work_duration: number;
  idle_threshold_minutes: number;
  enable_idle_detection: boolean;
  heartbeat_interval_seconds: number;
  work_start_time: string;
  work_end_time: string;
  working_days: number[];
  enable_break_warnings: boolean;
  enable_idle_warnings: boolean;
  warning_threshold_break: number;
  warning_threshold_idle: number;
  late_grace_minutes: number;
  early_leave_grace_minutes: number;
  created_at?: Date;
  updated_at?: Date;
}
export type AttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "early_leave"
  | "half_day";
export interface IDailyAttendance {
  employee: {
    _id: string;
    name: string;
    email: string;
    role: string;
    image?: string;
  };
  date: string;
  first_login_time: string | null;
  last_logout_time: string | null;
  total_working_minutes: number;
  total_break_minutes: number;
  total_idle_minutes: number;
  total_sessions: number;
  status: AttendanceStatus;
  is_currently_active: boolean;
  current_session_status: "active" | "paused" | "on_break" | null;
}
export interface IAttendanceReportData {
  data: IDailyAttendance[];
  employees: Array<{ _id: string; name: string; email: string }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    start_date: string;
    end_date: string;
    admin_id: string | null;
    report_type: "daily" | "weekly" | "monthly";
  };
  summary: {
    total_employees: number;
    total_present: number;
    total_absent: number;
    total_late: number;
    average_working_minutes: number;
  };
}
export interface ICurrentSessionData {
  session_id: string;
  status: "active" | "paused" | "on_break";
  login_time: string;
  last_heartbeat_at: string;
  current_work_duration: number;
  current_break_duration: number;
  total_break_duration: number;
  total_idle_duration: number;
  is_on_break: boolean;
  current_interval_type: BreakType | null;
  break_start_time: string | null;
  remaining_break_time: number;
}
export type SessionAction =
  | "start"
  | "end"
  | "pause"
  | "resume"
  | "break_start"
  | "break_end"
  | "idle"
  | "heartbeat";
export interface ISessionActionRequest {
  action: SessionAction;
  reason?: string;
}
export interface ISessionActionResponse {
  session_id: string;
  status: EmployeeSessionStatus;
  current_duration: number;
}
