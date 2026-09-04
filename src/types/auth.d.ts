import { IRoleType } from "@/features/admin/types/roleType";
import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    _id: string;
    email?: string;
    name?: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    role?: IRoleType | "admin" | "superadmin" | "masteradmin" | "customer" | string;
    photo?: string;
    address?: string;
    district?: string;
    thana?: string;
    status?: string;
    isActive?: boolean;
    createdAt?: string | Date;
    lastLogin?: string | Date;
    expiresIn?: string;
    accessToken?: string;
    token?: string;
  }

  interface Session {
    accessToken: string;
    user: {
      _id: string;
      email?: string;
      name?: string;
      phone?: string;
      first_name?: string;
      last_name?: string;
      role?: string; // "admin" | "superadmin" | "masteradmin" | "customer"
      photo?: string;
      address?: string;
      district?: string;
      thana?: string;
      status?: string;
      isActive?: boolean;
      createdAt?: string | Date;
      lastLogin?: string | Date;
      accessToken?: string;
      token?: string;
    } & User;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    _id: string;
    email?: string;
    name?: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    role?: string; // "admin" | "superadmin" | "masteradmin" | "customer"
    photo?: string;
    address?: string;
    district?: string;
    thana?: string;
    status?: string;
    expiresIn?: string;
    accessToken?: string;
    user?: any;
  }
}
