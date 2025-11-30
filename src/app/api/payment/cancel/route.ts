import { NextResponse } from "next/server";

const getBaseUrl = () => {
  return process.env.NEXT_PUBLIC_BASE_URL;
};

export async function POST(request: Request) {
  return NextResponse.redirect(new URL(`/payment/cancel`, getBaseUrl()), 303);
}
