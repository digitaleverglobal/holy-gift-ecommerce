import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { env } from "./config";

/**
 * Admin-API writes a logged-in storefront customer legitimately makes.
 * Add here if a new storefront feature posts to /api/admin.
 */
const CUSTOMER_ADMIN_WRITES: { method: string; path: string }[] = [
  { method: "POST", path: "/api/admin/supports" }, // support ticket form
  { method: "POST", path: "/api/admin/order-management/incomplete-order" }, // checkout capture
  { method: "POST", path: "/api/admin/auth/logout" },
];

function isCustomerAllowedAdminWrite(method: string, pathname: string) {
  const path = pathname.replace(/\/+$/, "");
  return CUSTOMER_ADMIN_WRITES.some(
    (w) => w.method === method && w.path === path,
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = await getToken({
    req: request,
    secret: env.NEXTAUTH_SECRET,
  });

  // Get user role from token
  const userRole = token?.role as string | undefined;

  // ========== ADMIN API WRITE PROTECTION ==========
  // Most admin API routes only check "is someone logged in", which a
  // storefront customer session also passes. Customers may READ admin APIs
  // (the storefront loads categories, products, hero, etc. from them) but may
  // only WRITE to the few endpoints the storefront actually uses.
  if (
    userRole === "customer" &&
    pathname.startsWith("/api/admin/") &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    !isCustomerAllowedAdminWrite(request.method, pathname)
  ) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }

  // Define route types
  const isAdminLoginPage = pathname === "/admin/login";
  const isCustomerLoginPage = pathname === "/login";
  const isCustomerRegistrationPage = pathname === "/registration";
  const isAdminRoute = pathname.startsWith("/admin") && !isAdminLoginPage;
  const isCustomerDashboardRoute = pathname.startsWith("/customer/dashboard");
  const isAdminRoot = pathname === "/admin" || pathname === "/admin/";

  // ========== ADMIN ROUTE PROTECTION ==========

  // If accessing /admin or /admin/ → redirect to dashboard (only if admin)
  if (isAdminRoot) {
    if (!token) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      return NextResponse.redirect(loginUrl);
    }
    if (userRole === "customer") {
      // Customers cannot access admin area
      const customerDashboard = request.nextUrl.clone();
      customerDashboard.pathname = "/customer/dashboard/profile";
      return NextResponse.redirect(customerDashboard);
    }
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/admin/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  // If admin/superadmin/masteradmin logged in and trying to go to /admin/login → redirect to admin dashboard
  if (
    isAdminLoginPage &&
    token &&
    (userRole === "admin" || userRole === "superadmin" || userRole === "masteradmin")
  ) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/admin/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  // If customer trying to access admin login → redirect to customer login
  if (isAdminLoginPage && token && userRole === "customer") {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // If accessing any protected /admin/* page without token → redirect to admin login
  if (isAdminRoute && !token) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If customer trying to access admin routes → block and redirect
  if (isAdminRoute && userRole === "customer") {
    const customerDashboard = request.nextUrl.clone();
    customerDashboard.pathname = "/customer/dashboard/profile";
    return NextResponse.redirect(customerDashboard);
  }

  // ========== CUSTOMER ROUTE PROTECTION ==========

  // If customer logged in and trying to access /login → redirect to customer dashboard
  if (isCustomerLoginPage && token && userRole === "customer") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/customer/dashboard/profile";
    return NextResponse.redirect(dashboardUrl);
  }

  // If admin/superadmin/masteradmin trying to access customer login → redirect to admin dashboard
  if (
    isCustomerLoginPage &&
    token &&
    (userRole === "admin" || userRole === "superadmin" || userRole === "masteradmin")
  ) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/admin/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  // If customer logged in and trying to access /registration → redirect to customer dashboard
  if (isCustomerRegistrationPage && token && userRole === "customer") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/customer/dashboard/profile";
    return NextResponse.redirect(dashboardUrl);
  }

  // If admin/superadmin/masteradmin trying to access customer registration → redirect to admin dashboard
  if (
    isCustomerRegistrationPage &&
    token &&
    (userRole === "admin" || userRole === "superadmin" || userRole === "masteradmin")
  ) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/admin/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  // If accessing customer dashboard without token → redirect to customer login
  if (isCustomerDashboardRoute && !token) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If admin/superadmin/masteradmin trying to access customer dashboard → block and redirect
  if (
    isCustomerDashboardRoute &&
    (userRole === "admin" || userRole === "superadmin" || userRole === "masteradmin")
  ) {
    const adminDashboard = request.nextUrl.clone();
    adminDashboard.pathname = "/admin/dashboard";
    return NextResponse.redirect(adminDashboard);
  }

  // Default response
  const response = NextResponse.next();

  // Optional: Set CORS headers for API routes
  if (pathname.startsWith("/api/")) {
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
    response.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
