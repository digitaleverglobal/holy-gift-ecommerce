import { NextResponse } from "next/server";

// Success redirection handler
export async function POST(request: Request) {
  console.log("Body Here from success:", request.body);
  return NextResponse.redirect(new URL(`/payment/success`, request.url), 303);
}
