import { IRoleType } from "@/features/admin/types/roleType";
import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    _id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    role?: IRoleType;
    photo?: string;
    expiresIn: string;
    accessToken: string; // Ensure accessToken is included
    token?: string; // Ensure token is included
  }
  interface Session {
    accessToken: string;
    user: {
      _id: string;
      email: string;
      first_name?: string;
      last_name?: string;
      role?: string;
      photo?: string;
      accessToken?: string; // Ensure accessToken is included
      token?: string; // Ensure token is included
    } & User; // Extend the user object with the User interface
    // } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    _id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    role?: string;
    photo?: string;
    expiresIn: string;
  }
}
