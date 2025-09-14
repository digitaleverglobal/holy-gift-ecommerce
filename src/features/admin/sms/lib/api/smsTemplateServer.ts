import { cookies } from "next/headers";

export const getSmsTemplates = async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/sms-templates`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch SMS templates");
  }

  return response.json();
};

export const getSmsTemplate = async (id: string) => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/sms-templates/${id}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch SMS template");
  }
  return response.json();
};
