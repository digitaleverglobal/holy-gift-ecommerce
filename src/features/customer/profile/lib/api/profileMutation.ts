import { cookies } from "next/headers";
import { ProfileResponse } from "../../types/profile.types";
import { getServerAuthSession } from "@/lib/authOptions";
export const updateCustomerProfile = async (
  data: FormData
): Promise<ProfileResponse> => {
  const session = await getServerAuthSession();

  if (!session?.user?._id) {
    throw new Error("Unauthorized");
  }

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/customer/auth/profile`,
    {
      headers: {
        Cookie: cookieHeader,
      },
      method: "PUT",
      body: data,
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || "Failed to update profile");
  }

  return response.json();
};
