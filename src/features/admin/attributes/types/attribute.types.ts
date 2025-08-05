import mongoose, { type Document } from "mongoose";

export interface IAttribute extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
}
