import { env } from "@/config";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { getServerSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const { email, password } = credentials as {
          email: string;
          password: string;
        };
        console.log("Input Password:", password);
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
              },
            }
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

            const res = await sendSMS({
              templateKey: "user_login",
              variables: {
                agent_name: agentName,
                email: email,
                date_and_time: dateTime,
              },
            });
            console.log("SMS--->", res);
            return { ...data.data.user, token: data.data.token };
          } else {
            // Throw the specific error message from the API response
            throw new Error(
              data.message || data.error?.message || "Invalid email or password"
            );
          }
        } catch (error) {
          console.error("Error during login", error);
          return null;
        }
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
    async jwt({ token, user }) {
      if (user) {
        token._id = user._id;
        token.email = user.email;
        token.role = user.role?.role;
        token.first_name = user.first_name;
        token.last_name = user.last_name;
        token.photo = user.photo;
        token.expiresIn = user.expiresIn;
        token.accessToken = user.token; // Ensure token is set
        token.user = user;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = token.user as typeof session.user;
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
