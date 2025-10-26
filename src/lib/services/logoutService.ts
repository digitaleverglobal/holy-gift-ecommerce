/**
 * Utility service for handling user logout with activity logging
 */
export class LogoutService {
  /**
   * Logs logout activity before user logs out
   * @param options - Optional callback URL
   * @returns Promise<void>
   */
  static async logoutWithActivity(options?: { callbackUrl?: string }) {
    try {
      // Log the logout activity first
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      console.error("Failed to log logout activity:", error);
      // Continue with logout even if logging fails
    }

    return { success: true };
  }
}

/**
 * Convenience function for logout with activity logging
 * @param callbackUrl - URL to redirect to after logout
 */
export const logoutWithActivity = async (
  callbackUrl: string = "/admin/login"
) => {
  await LogoutService.logoutWithActivity({ callbackUrl });
};
