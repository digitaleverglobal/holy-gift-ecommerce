import { env } from "@/config";
import axios from "axios";
import { cookies } from "next/headers";

export async function getAllGateways() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const res = await axios.get(`${env.NEXT_PUBLIC_API_URL}/gateway`, {
    headers: {
      Cookie: cookieHeader,
    },
  });
  return res.data;
}

export async function getGatewayById(id: string) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const res = await axios.get(`${env.NEXT_PUBLIC_API_URL}/gateway/${id}`, {
    headers: {
      Cookie: cookieHeader,
    },
  });
  return res.data;
}
