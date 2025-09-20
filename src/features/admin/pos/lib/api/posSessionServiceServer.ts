// export const getCurrentPOSSession = async (): Promise<POSSessionResponse> => {
//   try {
//     const { data } = await api.get<POSSessionResponse>("/pos-sessions");
//     return data;
//   } catch (error: any) {
//     throw {
//       success: false,
//       message:
//         error.response?.data?.error?.message || "Failed to get POS session",
//     };
//   }
// };

import { cookies } from "next/headers";
import { POSSessionResponse } from "./posSessionService";

export const getCurrentPOSSessionServer =
  async (): Promise<POSSessionResponse> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore.toString();

      const { data } = (await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/pos-sessions`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
        }
      ).then((res) => res.json())) as POSSessionResponse;

      return {
        success: true,
        data: data,
      };
    } catch (error: any) {
      throw {
        success: false,
        message:
          error.response?.data?.error?.message || "Failed to get POS session",
      };
    }
  };
