// app/admin/product-management/products/manufacture/page.tsx
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ManufactureComponent from "@/features/admin/products/components/manufacture/ManufactureComponent";
import { ManufactureModel } from "@/features/admin/products/schema/manufacture.schema";
import api from "@/lib/api";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Product Management - Manufacturing",
  description: "Manage manufacturing processes and track production.",
};

// Define query parameter keys for manufacturing
const manufacturingQueryKeysName = [
  "page",
  "limit",
  "query",
  "status",
  "from",
  "to",
];

// async function fetchManufacturingData(
//   searchParams: Record<string, string | string[] | undefined>
// ) {
//   try {
//     await connectToDatabase();

//     // Filter and build query parameters
//     const params = Object.fromEntries(
//       manufacturingQueryKeysName
//         .filter((key) => searchParams[key] !== undefined)
//         .map((key) => [key, searchParams[key]])
//     );

//     // Build query string
//     const queryString = Object.entries(params)
//       .map(([key, value]) =>
//         Array.isArray(value)
//           ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
//           : `${key}=${encodeURIComponent(value ?? "")}`
//       )
//       .join("&");

//     const data = await api
//       .get(`${process.env.NEXT_PUBLIC_API_URL}/manufacturing?${queryString}`)
//       .catch((error) => {
//         console.log("Error fetching manufacturing data:", error);
//         throw error;
//       });

//     return data?.data;
//   } catch (error) {
//     console.error("Error in fetchManufacturingData:", error);

//     // Return default/fallback data
//     return {
//       data: [],
//       pagination: {
//         total: 0,
//         page: 1,
//         limit: 10,
//         totalPages: 0,
//       },
//     };
//   }
// }

// Alternative approach without API call - direct database query
async function fetchManufacturingDataDirect(
  searchParams: Record<string, string | string[] | undefined>
) {
  try {
    await connectToDatabase();

    const page = Math.max(
      1,
      parseInt((searchParams.page as string) || "1", 10)
    );
    const limit = Math.min(
      100,
      Math.max(1, parseInt((searchParams.limit as string) || "10", 10))
    );
    const skip = (page - 1) * limit;
    const query = searchParams.query as string;
    const status = searchParams.status as string;

    // Build filter
    const filter: any = {};

    // Status filter
    if (status && status.toLowerCase() !== "all") {
      filter.status = { $regex: new RegExp(`^${status}$`, "i") };
    }

    // Date range filter
    const from = searchParams.from as string;
    const to = searchParams.to as string;
    if (from || to) {
      filter.created_at = {};
      if (from) {
        filter.created_at.$gte = new Date(from);
      }
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.created_at.$lte = toDate;
      }
    }

    // Search query
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQuery, "i");

      const pipeline: any[] = [
        // Lookup input product
        {
          $lookup: {
            from: "products",
            localField: "inputProducts",
            foreignField: "_id",
            as: "inputProductDetails",
          },
        },
        {
          $unwind: {
            path: "$inputProductDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        // Lookup output product
        {
          $lookup: {
            from: "products",
            localField: "outputProduct",
            foreignField: "_id",
            as: "outputProductDetails",
          },
        },
        {
          $unwind: {
            path: "$outputProductDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        // Match conditions including search
        {
          $match: {
            ...filter,
            $or: query
              ? [
                  { note: regex },
                  { "inputProductDetails.title": regex },
                  { "outputProductDetails.title": regex },
                  { "inputProductDetails.SKU": regex },
                  { "outputProductDetails.SKU": regex },
                ]
              : [{}],
          },
        },
        { $sort: { created_at: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const countPipeline: any[] = [
        {
          $lookup: {
            from: "products",
            localField: "inputProducts",
            foreignField: "_id",
            as: "inputProductDetails",
          },
        },
        {
          $unwind: {
            path: "$inputProductDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "outputProduct",
            foreignField: "_id",
            as: "outputProductDetails",
          },
        },
        {
          $unwind: {
            path: "$outputProductDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $match: {
            ...filter,
            $or: query
              ? [
                  { note: regex },
                  { "inputProductDetails.title": regex },
                  { "outputProductDetails.title": regex },
                  { "inputProductDetails.SKU": regex },
                  { "outputProductDetails.SKU": regex },
                ]
              : [{}],
          },
        },
        { $count: "total" },
      ];

      const [manufacturingData, countResult] = await Promise.all([
        ManufactureModel.aggregate(pipeline),
        ManufactureModel.aggregate(countPipeline),
      ]);

      const totalCount = countResult[0]?.total || 0;

      return {
        data: manufacturingData,
        pagination: {
          total: totalCount,
          page,
          limit,
          totalPages: Math.ceil(totalCount / limit),
        },
      };
    }

    // Without search query
    const [manufacturingData, totalCount] = await Promise.all([
      ManufactureModel.find(filter)
        .populate("inputProductDetails")
        .populate("outputProductDetails")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ManufactureModel.countDocuments(filter),
    ]);

    return {
      data: manufacturingData,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  } catch (error) {
    console.error("Error in fetchManufacturingDataDirect:", error);
    return {
      data: [],
      pagination: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      },
    };
  }
}

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  {
    label: "Manufacture",
    href: "/admin/product-management/products/manufacture",
  },
];

export default async function ManufacturePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  // Fetch all required data in parallel
  const [manufacturingData, rawMaterials, finalProducts] = await Promise.all([
    // Choose one approach:
    // fetchManufacturingData(resolvedSearchParams), // API call approach
    fetchManufacturingDataDirect(resolvedSearchParams), // Direct DB approach

    ProductModel.find({ type: "raw-material" }).lean().exec(),
    ProductModel.find({ type: { $ne: "raw-material" } })
      .lean()
      .exec(),
  ]);

  const manufacturingRecords = JSON.parse(
    JSON.stringify(manufacturingData.data || [])
  );
  const rawMaterialsList = JSON.parse(JSON.stringify(rawMaterials));
  const finalProductsList = JSON.parse(JSON.stringify(finalProducts));

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <ManufactureComponent
        finalProducts={finalProductsList}
        rawMaterials={rawMaterialsList}
        manufacturingData={manufacturingRecords}
        totalRecords={manufacturingData.pagination?.total || 0}
        currentPage={manufacturingData.pagination?.page || 1}
      />
    </StrictUserPermissionsWrapper>
  );
}
