// import mongoose from "mongoose";
// import { NotFoundError, ValidationError } from "@/lib/errors/custom-errors";
// import { IUser, UserModel } from "../../schema/user.schema";
// import { connectToDatabase } from "@/database/db";

// export class UserService {
//   static async createUser(userData: Partial<IUser>): Promise<IUser> {
//     await connectToDatabase();

//     const user = new UserModel(userData);
//     await user.save();
//     return user;
//   }

//   static async getUserById(id: string): Promise<IUser | null> {
//     await connectToDatabase();

//     if (!mongoose.Types.ObjectId.isValid(id)) {
//       throw new ValidationError("Invalid user ID");
//     }

//     return UserModel.findById(id).select("-password").lean();
//   }

//   static async getUserByEmail(email: string): Promise<IUser | null> {
//     await connectToDatabase();

//     return UserModel.findOne({ email: email.toLowerCase() })
//       .select("-password")
//       .lean();
//   }

//   static async updateUser(
//     id: string,
//     updateData: Partial<IUser>
//   ): Promise<IUser | null> {
//     await connectToDatabase();

//     if (!mongoose.Types.ObjectId.isValid(id)) {
//       throw new ValidationError("Invalid user ID");
//     }

//     const user = await UserModel.findByIdAndUpdate(
//       id,
//       { ...updateData, updatedAt: new Date() },
//       { new: true, runValidators: true }
//     ).select("-password");

//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     return user;
//   }

//   static async deleteUser(id: string): Promise<boolean> {
//     await connectToDatabase();

//     if (!mongoose.Types.ObjectId.isValid(id)) {
//       throw new ValidationError("Invalid user ID");
//     }

//     const result = await UserModel.findByIdAndDelete(id);
//     return !!result;
//   }

//   static async getUsers(
//     options: {
//       page?: number;
//       limit?: number;
//       sort?: string;
//       order?: "asc" | "desc";
//       filter?: any;
//     } = {}
//   ): Promise<{ users: IUser[]; total: number }> {
//     await connectToDatabase();

//     const {
//       page = 1,
//       limit = 10,
//       sort = "createdAt",
//       order = "desc",
//       filter = {},
//     } = options;

//     const skip = (page - 1) * limit;
//     const sortObj = { [sort]: order === "asc" ? 1 : -1 };

//     const [users, total] = await Promise.all([
//       UserModel.find(filter)
//         .select("-password")
//         .sort(sortObj)
//         .skip(skip)
//         .limit(limit)
//         .lean(),
//       UserModel.countDocuments(filter),
//     ]);

//     return { users, total };
//   }

//   static async toggleUserStatus(id: string): Promise<IUser | null> {
//     await connectToDatabase();

//     if (!mongoose.Types.ObjectId.isValid(id)) {
//       throw new ValidationError("Invalid user ID");
//     }

//     const user = await User.findById(id);
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     user.isActive = !user.isActive;
//     await user.save();

//     return user.toJSON();
//   }
// }
