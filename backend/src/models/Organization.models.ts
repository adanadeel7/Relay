import mongoose, { Schema, Types } from "mongoose";

export interface OrganizationInterface {
  name: string;
  slug: string;
  author: Types.ObjectId;
}

const OrganizationSchema = new Schema<OrganizationInterface>(
  {
    name: {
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
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export const Organization = mongoose.model<OrganizationInterface>(
  "Organization",
  OrganizationSchema,
);