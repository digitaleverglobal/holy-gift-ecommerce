// "use server";

// import dbConnect from "@/database/db";
// import UserModel from "../../schema/user.schema";
// import { sendResponse } from "@/utils/sendResponse";

// export const createUser = async (email: string, password: string) => {
//   try {
//     await dbConnect();
//     const isExist = await UserModel.findOne({ email });
//     if (isExist) {
//       return sendResponse(false, "User already exists");
//     }
//     const user = await UserModel.create({ email, password });
//     if (!user) {
//       return sendResponse(false, "User creation failed");
//     }
//     return sendResponse(true, "User created successfully", user);
//   } catch (error) {
//     console.error("Error creating user:", error);
//     throw new Error("User creation failed");
//   }
// };
