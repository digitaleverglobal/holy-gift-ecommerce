import { env } from "@/config";
import { getServerSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {},
      async authorize(credentials) {
        const { email, password } = credentials as {
          email: string;
          password: string;
        };
        console.log(email, password);
        try {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/auth/login`,
            {
              // Adjust URL as needed
              method: "POST",
              body: JSON.stringify({ email, password }),
              headers: { "Content-Type": "application/json" },
            }
          );
          const data = await res.json();
          console.log("Data: ", data);
          // user.expiresIn =
          //   remember_me === "true"
          //     ? dayjs().add(7, "day").toISOString()
          //     : dayjs().add(8, "hour").toISOString();
          // Return a user object
          if (res.ok && data.success) {
            // Return user object with your JWT – NextAuth will handle session
            return { ...data.data.user, token: data.data.token };
          } else {
            throw new Error("Invalid email or password");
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
    signIn: "/",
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
      // if (token) {
      //   session.expiresIn = token["expiresIn"];
      // }
      // return {
      //   ...session,
      //   user: {
      //     _id: token._id,
      //     email: token.email,
      //     role: token.role,
      //     first_name: token.first_name,
      //     last_name: token.last_name,
      //     photo: token.photo,
      //   },
      // };
      session.user = token.user as typeof session.user;
      session.accessToken =
        typeof token.accessToken === "string" ? token.accessToken : "";
      return session;
    },
  },
};

export const getServerAuthSession = () => getServerSession(authOptions);
