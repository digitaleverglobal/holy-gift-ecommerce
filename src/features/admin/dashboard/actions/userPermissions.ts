import { AdminModel } from "@/database/models";
import { IPermission } from "../../permission/types/permissions.types";
import { connectToDatabase } from "@/database/db";

export const getUserPermissions = async (
  email: string
): Promise<IPermission[]> => {
  await connectToDatabase();
  const user = await AdminModel.findOne({ email })
    .populate({
      path: "admin_role",
      populate: { path: "permissions", model: "Permission" },
    })
    .exec();

  return user?.admin_role?.permissions ?? [];
};
