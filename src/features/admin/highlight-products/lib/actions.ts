import { connectToDatabase } from "@/database/db";
import { HighlightProductTypeModel } from "../schema/highlightProductType.schema";
import { IHighlightProductType } from "../types";

export async function getHighlightProductTypes(): Promise<
  IHighlightProductType[]
> {
  try {
    await connectToDatabase();

    const highlightTypes = await HighlightProductTypeModel.find()
      .sort({ display_order: 1 })
      .exec();

    return highlightTypes.map((type) =>
      type.toObject()
    ) as IHighlightProductType[];
  } catch (error) {
    console.error("Error fetching highlight product types:", error);
    return [];
  }
}
