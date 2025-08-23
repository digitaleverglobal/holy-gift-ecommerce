import { cookies } from "next/headers";
import {
  IncomePurposesResponse,
  IncomesResponse,
  IncomeSummaryResponse,
} from "./incomeService";

export const getIncomePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<IncomePurposesResponse> => {
  //   const response = await api.get("/incomes/income-purposes", { params });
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
    `${process.env.NEXT_PUBLIC_API_URL}/incomes/income-purposes${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch income purposes");
  }

  return response.json();
};
// export const getIncomes = async (params?: {
//   page?: number;
//   limit?: number;
//   sort?: string;
//   order?: "asc" | "desc";
//   search?: string;
//   purpose?: string;
//   start_date?: string;
//   end_date?: string;
//   min_amount?: number;
//   max_amount?: number;
// }): Promise<IncomesResponse> => {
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
//   const cookieStore = await cookies();
//   const cookieHeader = cookieStore.toString();

//   const response = await fetch(
//     `${process.env.NEXT_PUBLIC_API_URL}/incomes${queryString}`,
//     {
//       headers: {
//         "Content-Type": "application/json",
//         Cookie: cookieHeader,
//       },
//       method: "GET",
//     }
//   );
//   if (!response.ok) {
//     throw new Error("Failed to fetch income data");
//   }

//   return response.json();
// };
export const getIncomesSummary = async (): Promise<IncomeSummaryResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/incomes?summary=true`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch income summary");
  }

  return response.json();
};
export const getIncomes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  purpose?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
}): Promise<IncomesResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/incomes${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch income data");
  }

  return response.json();
};
