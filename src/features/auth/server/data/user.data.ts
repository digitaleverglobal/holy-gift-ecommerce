"use server";

import dbConnect from "@/database/db";
import UserModel from "../../schema/user.schema";
import { sendResponse } from "@/utils/sendResponse";

export const getAllUsers = async () => {
  try {
    await dbConnect();
    let users = await UserModel.find({});
    users = JSON.parse(JSON.stringify(users));

    return sendResponse(true, "Users fetched successfully", users);
  } catch (error) {
    console.error("Error fetching users:", error);
    throw new Error("Failed to fetch users");
  }
};
