"use server";

import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  ProductVariantModel,
  CustomerTagModel,
} from "@/database/models";

interface IEmployee {
  _id: string;
  name: string;
  email: string;
}

interface IProductVariant {
  _id: string;
  SKU: string;
  product_title: string;
}

interface ITag {
  _id: string;
  name: string;
  description?: string;
}

interface IGetFollowupFilterDataResponse {
  success: boolean;
  data?: {
    employees: IEmployee[];
    products: IProductVariant[];
    tags: ITag[];
  };
  error?: string;
}

/**
 * Get filter data for follow-up management
 * Fetches employees, product variants, and tags for dropdown filters
 * @param search - Optional search term for products
 * @returns Filter data for dropdowns
 */
export async function getFollowupFilterData(
  search?: string
): Promise<IGetFollowupFilterDataResponse> {
  try {
    await connectToDatabase();

    // Fetch employees (Admins)
    const employees = await AdminModel.find({ isActive: true })
      .select("_id name email")
      .sort({ name: 1 })
      .lean();
    console.log(`
  Follow up employee: ${employees}
      `);
    // Fetch product variants with search capability
    const productQuery: any = {};

    // Build product search pipeline
    const productPipeline: any[] = [
      // Lookup product details
      {
        $lookup: {
          from: "products",
          localField: "product_id",
          foreignField: "_id",
          as: "product",
          pipeline: [
            {
              $project: {
                title: 1,
              },
            },
          ],
        },
      },
      // Unwind product
      {
        $unwind: {
          path: "$product",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    // Add search filter if provided
    if (search) {
      productPipeline.push({
        $match: {
          $or: [
            { SKU: { $regex: search, $options: "i" } },
            { "product.title": { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Add projection and sorting
    productPipeline.push(
      {
        $project: {
          _id: 1,
          SKU: 1,
          product_title: "$product.title",
        },
      },
      {
        $sort: { product_title: 1, SKU: 1 },
      },
      {
        $limit: 100, // Limit to 100 products for dropdown
      }
    );

    const products = await ProductVariantModel.aggregate(productPipeline);

    // Fetch tags
    const tags = await CustomerTagModel.find({ is_active: true })
      .select("_id name description")
      .sort({ name: 1 })
      .lean();

    // Transform to plain objects
    const transformedEmployees: IEmployee[] = employees.map((emp: any) => ({
      _id: emp._id.toString(),
      name: emp.name || emp.email,
      email: emp.email,
    }));
    console.log(`
  Follow up transformed employees: ${transformedEmployees.map(e => e.name).join(', ')}
      `);
    const transformedProducts: IProductVariant[] = products.map(
      (prod: any) => ({
        _id: prod._id.toString(),
        SKU: prod.SKU,
        product_title: prod.product_title || "Unknown Product",
      })
    );

    const transformedTags: ITag[] = tags.map((tag: any) => ({
      _id: tag._id.toString(),
      name: tag.name,
      description: tag.description,
    }));

    return {
      success: true,
      data: {
        employees: JSON.parse(JSON.stringify(transformedEmployees)),
        products: JSON.parse(JSON.stringify(transformedProducts)),
        tags: JSON.parse(JSON.stringify(transformedTags)),
      },
    };
  } catch (error) {
    console.error("Error fetching follow-up filter data:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to fetch filter data",
    };
  }
}
