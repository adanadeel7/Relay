import mongoose, { Schema, Types } from "mongoose";

export interface MembershipInterface {
  userId: Types.ObjectId;
  orgId: Types.ObjectId;
  role: "owner" | "admin" | "member";
}

const MembershipSchema = new Schema<MembershipInterface>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orgId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "member",
    },
  },
  { timestamps: true }
);

MembershipSchema.index({ userId: 1, orgId: 1 }, { unique: true });

export const Membership = mongoose.model<MembershipInterface>(
  "Membership",
  MembershipSchema
);