import crypto from "crypto";
import jwt from "jsonwebtoken";
import { getServerAuthSession } from "@/lib/authOptions";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";

export const ORDER_ACCESS_COOKIE = "order_confirmation_access";

function secret() {
  const value =
    process.env.ORDER_CONFIRMATION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("Order confirmation secret is not configured");
  return value;
}

export function createOrderAccessToken(orderId: string, customerId: string) {
  return jwt.sign(
    { orderId, customerId, purpose: "order_confirmation" },
    secret(),
    {
      expiresIn: "24h",
    },
  );
}

export function verifyOrderAccessToken(
  token: string | undefined,
  orderId: string,
) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret()) as jwt.JwtPayload;
    return payload.purpose === "order_confirmation" &&
      payload.orderId === orderId
      ? String(payload.customerId)
      : null;
  } catch {
    return null;
  }
}

export async function authorizeOrderCustomer(
  order: { _id: unknown; customer: unknown },
  cookieToken?: string,
) {
  const orderId = String(order._id);
  const customerId = String(order.customer);
  if (verifyOrderAccessToken(cookieToken, orderId) === customerId) return true;

  const session = await getServerAuthSession();
  if (!session?.user || session.user.role !== "customer") return false;
  const phone = session.user.phone;
  const email = session.user.email;
  const variants = phone
    ? [
        phone,
        phone.startsWith("0") ? `+880${phone.slice(1)}` : phone,
        phone.startsWith("+880") ? `0${phone.slice(4)}` : phone,
      ]
    : [];
  if (variants.length === 0 && !email) return false;
  const customer = await CustomerModel.findOne({
    $or: [
      ...variants.map((value) => ({ phone: value })),
      ...(email ? [{ email }] : []),
    ],
  })
    .select("_id")
    .lean();
  return (
    String((customer as { _id?: unknown } | null)?._id || "") === customerId
  );
}

export function hashOtp(orderId: string, otp: string) {
  return crypto
    .createHmac("sha256", secret())
    .update(`${orderId}:${otp}`)
    .digest("hex");
}

export function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function maskPhone(phone: string) {
  const local = phone.replace(/^\+?88/, "");
  return local.length >= 4
    ? `${local.slice(0, 2)}******${local.slice(-3)}`
    : "******";
}
