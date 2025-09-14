import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { phone_number } = await req.json();

    console.log("api hitted");

    const response = await fetch("https://fraudbd.com/api/check-courier-info", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        api_key: process.env.FRAUDBD_API_KEY as string,
        user_name: process.env.FRAUDBD_USER as string,
        password: process.env.FRAUDBD_PASS as string,
      },
      body: JSON.stringify({ phone_number }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
