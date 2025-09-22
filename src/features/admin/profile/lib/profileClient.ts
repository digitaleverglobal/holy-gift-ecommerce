import {
  ProfileUpdateData,
  PasswordUpdateData,
} from "../schema/profile.schema";

export interface AdminProfile {
  _id: string;
  email: string;
  name?: string;
  phone?: string;
  address?: string;
  image?: string;
  role: "admin" | "superadmin";
  admin_role?: {
    _id: string;
    name: string;
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileResponse {
  success: boolean;
  data?: AdminProfile;
  message?: string;
  errors?: any[];
}

export class ProfileClient {
  private baseUrl = "/api/admin/profile";

  async getProfile(): Promise<ProfileResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      return await response.json();
    } catch (error) {
      console.error("Error fetching profile:", error);
      return {
        success: false,
        message: "Failed to fetch profile",
      };
    }
  }

  async updateProfile(data: ProfileUpdateData): Promise<ProfileResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "profile", ...data }),
      });

      return await response.json();
    } catch (error) {
      console.error("Error updating profile:", error);
      return {
        success: false,
        message: "Failed to update profile",
      };
    }
  }

  async updatePassword(data: PasswordUpdateData): Promise<ProfileResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "password", ...data }),
      });

      return await response.json();
    } catch (error) {
      console.error("Error updating password:", error);
      return {
        success: false,
        message: "Failed to update password",
      };
    }
  }
}

export const profileClient = new ProfileClient();
