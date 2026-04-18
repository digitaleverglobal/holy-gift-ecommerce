"use server";
import { cookies } from "next/headers";
import {
  AttributeItemsResponse,
  AttributesResponse,
} from "../../types/attribute.types";

export const getAttributeItems = async (): Promise<AttributeItemsResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/attribute-item`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch brands");
  }

  return response.json();
};

export const getAttributes = async (): Promise<AttributesResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/attribute`, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch brands");
  }

  return response.json();
};
