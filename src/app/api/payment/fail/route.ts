import { NextResponse } from "next/server";

export async function POST(request: Request) {
  return NextResponse.redirect(new URL(`/payment/fail`, request.url), 303);
}
