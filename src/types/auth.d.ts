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
  }
  interface Session {
    expiresIn: string;
    user: {
      _id: string;
      email: string;
      first_name?: string;
      last_name?: string;
      role?: string;
      photo?: string;
    } & DefaultSession["user"];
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
