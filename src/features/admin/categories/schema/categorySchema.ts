import mongoose, { Schema } from "mongoose";
import { ICategory } from "../types/categoryType";

const categorySchema = new Schema<ICategory>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    short_description: {
      type: String,
    },
    parent_category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    description: {
      type: String,
    },
    image_url: {
      type: String,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        //   delete (ret as any).password;
        //   return ret;
      },
    },
  }
);

const CategoryModel =
  mongoose.models.Category || mongoose.model("Category", categorySchema);
export default CategoryModel;
