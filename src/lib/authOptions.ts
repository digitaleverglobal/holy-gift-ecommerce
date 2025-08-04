import { getServerSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/database/db";
import { UserModel } from "@/features/auth/schema/user.schema";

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
        try {
          if (!email || !password) {
            throw new Error("Email and password required");
          }
          // Connect to the database
          await connectToDatabase();

          // Find the user by email
          const user = await UserModel.findOne({ email });
          if (!user) {
            return null;
          }
          // Compare the entered password with the hashed password in the database
          const isMatch = await bcrypt.compare(password, user.password);
          // const isMatch = false; // Replace with actual password comparison logic
          if (!isMatch) {
            return null;
          }
          // user.expiresIn =
          //   remember_me === "true"
          //     ? dayjs().add(7, "day").toISOString()
          //     : dayjs().add(8, "hour").toISOString();
          // Return a user object
          return user;
        } catch (error) {
          console.error("Error during login", error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    // maxAge: "",
  },
  pages: {
    signIn: "/",
  },
  secret: process.env.NEXTAUTH_SECRET,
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
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.expiresIn = token["expiresIn"];
      }
      return {
        ...session,
        user: {
          _id: token._id,
          email: token.email,
          role: token.role,
          first_name: token.first_name,
          last_name: token.last_name,
          photo: token.photo,
        },
      };
    },
  },
};

export const getServerAuthSession = () => getServerSession(authOptions);
