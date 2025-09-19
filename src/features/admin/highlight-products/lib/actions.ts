import { connectToDatabase } from "@/database/db";
import { HighlightProductTypeModel } from "../schema/highlightProductType.schema";
import { HighlightProductType } from "../types";
import { convertToPlainObject } from "@/utils/convertToPlainObject";

export async function getHighlightProductTypes(): Promise<
  HighlightProductType[]
> {
  try {
    await connectToDatabase();

    const highlightTypes = await HighlightProductTypeModel.find()
      .sort({ display_order: 1 })
      .lean()
      .exec();

    // Convert to plain objects for client serialization
    return convertToPlainObject(highlightTypes);
  } catch (error) {
    console.error("Error fetching highlight product types:", error);
    return [];
  }
}
