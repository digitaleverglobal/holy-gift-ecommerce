export interface CustomerProfile {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  district: string;
  thana: string;
  photo?: string;
  status?: string;
  isActive?: boolean;
  createdAt?: string | Date;
  lastLogin?: string | Date;
  role?: string;
}

export interface ProfileResponse {
  success: boolean;
  data: {
    user: CustomerProfile;
  };
  message?: string;
  timestamp: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string;
  email?: string;
  address: string;
  district: string;
  thana: string;
  photo?: string;
}
