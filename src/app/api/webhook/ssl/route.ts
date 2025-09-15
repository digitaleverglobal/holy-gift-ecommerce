export async function POST(request: Request) {
  try {
    // Get the raw body
    const bodyText = await request.text();

    // Parse urlencoded form
    const body = Object.fromEntries(new URLSearchParams(bodyText));

    console.log("IPN Received:", body);

    // You should respond with 200 OK quickly
    return new Response("IPN received", { status: 200 });
  } catch (err) {
    console.error("IPN error:", err);
    return new Response("Error", { status: 500 });
  }
}
