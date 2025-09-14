// import { cookies } from "next/headers";
// import { CouponsResponse } from "./couponServices";

// export const getCoupons = async (params?: {
//   page?: number;
//   limit?: number;
//   sort?: string;
//   order?: "asc" | "desc";
//   search?: string;
//   status?: string;
//   discount_type?: string;
// }): Promise<CouponsResponse> => {
//   const queryString = params
//     ? "?" +
//       Object.entries(params)
//         .filter(([_, v]) => v !== undefined && v !== null && v !== "")
//         .map(
//           ([k, v]) =>
//             `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
//         )
//         .join("&")
//     : "";

//   // Detect if running on the server
//   const isServer = typeof window === "undefined";

//   const headers: Record<string, string> = {
//     "Content-Type": "application/json",
//   };

//   if (isServer) {
//     // Server-side: attach cookies from incoming request
//     const cookieStore = cookies();
//     headers["Cookie"] = cookieStore.toString();
//   }

//   const response = await fetch(
//     `${process.env.NEXT_PUBLIC_API_URL}/coupons${queryString}`,
//     {
//       method: "GET",
//       headers,
//       credentials: isServer ? undefined : "include", // client-side sends cookies automatically
//     }
//   );

//   if (!response.ok) {
//     throw new Error(`Failed to fetch coupons: ${response.status}`);
//   }

//   return response.json();
// };
import { cookies } from "next/headers";
import { CouponsResponse } from "./couponServices";

export const getCoupons = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  discount_type?: string;
}): Promise<CouponsResponse> => {
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/coupons${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch coupons");
  }

  return response.json();
};
