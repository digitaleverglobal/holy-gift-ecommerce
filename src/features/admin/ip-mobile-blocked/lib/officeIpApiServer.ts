import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "../schema/officeIpModel";
import { AdminModel } from "@/database/models";
import type {
  OfficeIpFilters,
  OfficeIpApiResponse,
  OfficeIpTableData,
} from "../types/officeIpTypes";

export async function getAllOfficeIps(
  filters: OfficeIpFilters = {}
): Promise<OfficeIpApiResponse> {
  try {
    await connectToDatabase();

    const { page = 1, limit = 10, search, is_active } = filters;

    // Build query
    const query: any = {};

    if (search) {
      query.$or = [
        { ip_address: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    if (is_active !== undefined) {
      query.is_active = is_active;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get total count
    const totalDocuments = await OfficeIpModel.countDocuments(query);

    // Get data with population
    const data = await OfficeIpModel.find(query)
      .populate({
        path: "createdBy",
        select: "name email",
        model: AdminModel,
      })
      .populate({
        path: "updatedBy",
        select: "name email",
        model: AdminModel,
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Transform data for frontend
    const transformedData: OfficeIpTableData[] = data.map((item: any) => ({
      _id: item._id.toString(),
      ip_address: item.ip_address,
      description: item.description,
      is_active: item.is_active,
      createdBy: item.createdBy
        ? {
            _id: item.createdBy._id?.toString(),
            name: item.createdBy.name,
            email: item.createdBy.email,
          }
        : {
            _id: "",
            name: "Unknown",
            email: "",
          },
      updatedBy: item.updatedBy
        ? {
            _id: item.updatedBy._id?.toString(),
            name: item.updatedBy.name,
            email: item.updatedBy.email,
          }
        : undefined,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    const totalPages = Math.ceil(totalDocuments / limit);

    return {
      success: true,
      data: {
        data: transformedData,
        pagination: {
          currentPage: page,
          totalPages,
          totalDocuments,
          limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    };
  } catch (error) {
    console.error("Error fetching office IPs:", error);
    return {
      success: false,
      message: "Failed to fetch office IP addresses",
      data: null,
    };
  }
}
