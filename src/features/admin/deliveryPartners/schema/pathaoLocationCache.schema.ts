import mongoose, { Schema, type Document, type Model } from "mongoose";

// Pathao's city / zone / area lists, cached per environment so the location
// picker does not call Pathao on every open. One document per list.
export interface IPathaoLocationCache extends Document {
  environment: "live" | "sandbox";
  kind: "cities" | "zones" | "areas";
  parent_id: number | null; // city_id for zones, zone_id for areas
  items: unknown[];
  fetched_at: Date;
}

const pathaoLocationCacheSchema = new Schema<IPathaoLocationCache>(
  {
    environment: { type: String, enum: ["live", "sandbox"], required: true },
    kind: { type: String, enum: ["cities", "zones", "areas"], required: true },
    parent_id: { type: Number, default: null },
    items: { type: Schema.Types.Mixed, default: [] },
    fetched_at: { type: Date, required: true },
  },
  { collection: "pathao_location_cache" },
);

pathaoLocationCacheSchema.index(
  { environment: 1, kind: 1, parent_id: 1 },
  { unique: true },
);

export const PathaoLocationCacheModel: Model<IPathaoLocationCache> =
  (mongoose.models.PathaoLocationCache as Model<IPathaoLocationCache>) ||
  mongoose.model<IPathaoLocationCache>(
    "PathaoLocationCache",
    pathaoLocationCacheSchema,
  );
