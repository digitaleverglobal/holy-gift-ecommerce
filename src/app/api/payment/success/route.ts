import { NextResponse } from "next/server";

// Success redirection handler
export async function POST(request: Request, response: NextResponse) {
  console.log("Body Here from success:", request.body);
  console.log("URL Here from success:", request.url);
  console.log("Response Here from success:", response);
  // Redirect to a success page or handle accordingly
  return NextResponse.redirect(new URL(`/payment/success`, request.url), 303);
}
