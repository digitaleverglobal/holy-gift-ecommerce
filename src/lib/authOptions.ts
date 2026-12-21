import { env } from "@/config";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { getServerSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

export const authOptions: NextAuthOptions = {
  providers: [
    // Admin Login Provider
    CredentialsProvider({
      id: "admin-login",
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        deviceType: { label: "Device type", type: "text" },
      },
      async authorize(credentials, req) {
        const { email, password, deviceType } = credentials as {
          email: string;
          password: string;
          deviceType?: string;
        };
        // Extract IP and user agent from request headers
        const forwarded = req?.headers?.["x-forwarded-for"];
        const ip = forwarded
          ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.toString())
              .split(",")[0]
              .trim()
          : req?.headers?.["x-real-ip"]?.toString()?.trim() ||
            req?.headers?.["x-client-ip"]?.toString()?.trim() ||
            "unknown";

        const userAgent = req?.headers?.["user-agent"]?.toString() || "unknown";

        try {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/auth/login`,
            {
              method: "POST",
              body: JSON.stringify({ email, password, ip, userAgent }),
              headers: {
                "Content-Type": "application/json",
                "x-forwarded-for": ip,
                // Forward the browser's device signals so the login route can
                // apply the desktop-only rule. Without these, the server-side
                // call looks like a desktop request.
                "user-agent": userAgent,
                ...(req?.headers?.["sec-ch-ua-mobile"]
                  ? {
                      "sec-ch-ua-mobile":
                        req.headers["sec-ch-ua-mobile"].toString(),
                    }
                  : {}),
                ...(deviceType === "mobile" || deviceType === "tablet"
                  ? { "x-device-type": deviceType }
                  : {}),
              },
            },
          );
          const data = await res.json();
          // Return a user object
          if (res.ok && data.success) {
            // Return user object with your JWT – NextAuth will handle session
            const user = data.data.user;

            const agentName = `${user.name || ""}`.trim() || email;
            const dateTime = new Date().toLocaleString("en-US", {
              timeZone: "Asia/Dhaka",
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            });

            await sendSMS({
              templateKey: "user_login",
              variables: {
                agent_name: agentName,
                email: email,
                date_and_time: dateTime,
              },
            });

            // Return user with role field for admin
            return {
              ...data.data.user,
              token: data.data.token,
              role: user.role || "admin", // admin or superadmin
            };
          } else {
            // Throw the specific error message from the API response
            throw new Error(
              data.message ||
                data.error?.message ||
                "Invalid email or password",
            );
          }
        } catch (error) {
          console.error("Error during admin login", error);
          return null;
        }
      },
    }),

    // Customer Login Provider
    CredentialsProvider({
      id: "customer-login",
      name: "Customer Credentials",
      credentials: {
        phoneOrEmail: { label: "Phone or Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const { phoneOrEmail, password } = credentials as {
          phoneOrEmail: string;
          password: string;
        };

        try {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_BASE_URL}/api/customer/auth/login`,
            {
              method: "POST",
              body: JSON.stringify({ phoneOrEmail, password }),
              headers: {
                "Content-Type": "application/json",
              },
            },
          );
          const data = await res.json();

          if (res.ok && data.success) {
            const user = data.data.user;
            // Return user with role field for customer
            return {
              ...user,
              role: "customer", // Always set role as customer
            };
          } else {
            throw new Error(
              data.message || data.error?.message || "Invalid credentials",
            );
          }
        } catch (error) {
          console.error("Error during customer login", error);
          return null;
        }
      },
    }),

    // Google OAuth Provider for Customer Login
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12, // 12 hours
    updateAge: 60 * 60 * 6, // 6 hours
  },
  pages: {
    signIn: "/admin/login",
  },
  secret: env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }) {
      // Handle Google OAuth sign-in for customers
      if (account?.provider === "google") {
        try {
          // Call our API to create or update customer user
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_BASE_URL}/api/customer/auth/google-signin`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email: user.email,
                name: user.name,
                image: user.image,
                googleId: account.providerAccountId,
              }),
            },
          );

          const data = await response.json();

          if (response.ok && data.success) {
            // Merge customer data into user object
            Object.assign(user, data.data.user);
            return true;
          } else {
            console.error("Google sign-in failed:", data.message);
            return false;
          }
        } catch (error) {
          console.error("Error during Google sign-in:", error);
          return false;
        }
      }

      // Allow credential-based sign-in
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        // Store only essential fields to keep JWT token size small
        // Avoid storing entire user object or permissions array to prevent Cloudflare 502 errors
        token._id = user._id;
        token.email = user.email;
        token.name = user.name;
        token.phone = user.phone;
        // Handle role properly - check if it's an object or string
        token.role =
          typeof user.role === "object" && user.role?.role
            ? user.role.role
            : user.role || "customer";
        token.first_name = user.first_name;
        token.last_name = user.last_name;
        token.photo = user.photo;
        token.address = user.address;
        token.district = user.district;
        token.thana = user.thana;
        token.status = user.status;
        token.expiresIn = user.expiresIn;
        token.accessToken = user.token; // Ensure token is set
        token.image = user.image;
        token.isActive = user.isActive;

        // Store only admin_role ID or minimal object, not the full object with permissions
        let adminRoleValue = undefined;
        if ((user as any).admin_role) {
          adminRoleValue =
            typeof (user as any).admin_role === "object"
              ? {
                  _id: (user as any).admin_role._id,
                  role_name: (user as any).admin_role.role_name,
                }
              : (user as any).admin_role;
        }
        token.admin_role = adminRoleValue;
      }

      // IMPORTANT: Always maintain token.user for API route compatibility
      // Reconstruct from token fields (these persist across requests)
      // DO NOT include admin_role.permissions array to prevent JWT bloat
      // Include BOTH id and _id for backward compatibility (different parts of codebase use different conventions)
      token.user = {
        id: token._id, // Many API routes use session.user.id
        _id: token._id, // Some API routes use session.user._id
        email: token.email,
        name: token.name,
        phone: token.phone,
        role: token.role,
        first_name: token.first_name,
        last_name: token.last_name,
        photo: token.photo,
        address: token.address,
        district: token.district,
        thana: token.thana,
        status: token.status,
        image: token.image,
        isActive: token.isActive,
        admin_role: token.admin_role,
      };

      return token;
    },
    async session({ session, token }) {
      // Pass the reconstructed user object from token
      // This maintains compatibility with existing code while keeping JWT size small
      if (token.user) {
        session.user = token.user as typeof session.user;
      } else {
        // Fallback: reconstruct from individual token fields (for backward compatibility)
        session.user = {
          id: token._id, // Many API routes use session.user.id
          _id: token._id, // Some API routes use session.user._id
          email: token.email,
          name: token.name,
          phone: token.phone,
          role: token.role as string,
          first_name: token.first_name,
          last_name: token.last_name,
          photo: token.photo,
          address: token.address,
          district: token.district,
          thana: token.thana,
          status: token.status,
          image: token.image,
          isActive: token.isActive,
          admin_role: token.admin_role,
        } as any;
      }

      session.accessToken =
        typeof token.accessToken === "string" ? token.accessToken : "";
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
  },
};

export const getServerAuthSession = () => getServerSession(authOptions);
