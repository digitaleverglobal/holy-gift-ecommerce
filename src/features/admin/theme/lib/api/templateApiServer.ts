"use server";
import { cookies } from "next/headers";
import { ITemplateSelection } from "../../types/templateSelection.type";

export const getOrCreateTemplateSelection = async (): Promise<{
  success: boolean;
  data: ITemplateSelection;
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/template-selection`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch template selection");
  }

  return response.json();
};
