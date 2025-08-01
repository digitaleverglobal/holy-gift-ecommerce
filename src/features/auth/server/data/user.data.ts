"use server";

import { connectToDatabase } from "@/database/db";
import { sendResponse } from "@/utils/sendResponse";
import { UserModel } from "../../schema/user.schema";

export const getAllUsers = async () => {
  try {
    await connectToDatabase();
    let users = await UserModel.find({});
    users = JSON.parse(JSON.stringify(users));

    return sendResponse(true, "Users fetched successfully", users);
  } catch (error) {
    console.error("Error fetching users:", error);
    throw new Error("Failed to fetch users");
  }
};
