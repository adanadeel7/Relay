import mongoose, { Schema, Types, HydratedDocument } from "mongoose";

export type CredentialType =
  | "BEARER_TOKEN"
  | "API_KEY"
  | "BASIC_AUTH"
  | "CUSTOM_HEADER";

export interface ICredential {
  orgId: Types.ObjectId;
  name: string;
  type: CredentialType;
  encryptedData: string;
  iv: string;
  authTag: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CredentialDocument = HydratedDocument<ICredential>;

const CredentialSchema = new Schema<ICredential>(
  {
    orgId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["BEARER_TOKEN", "API_KEY", "BASIC_AUTH", "CUSTOM_HEADER"],
      required: true,
    },
    encryptedData: {
      type: String,
      required: true,
      select: false,
    },
    iv: {
      type: String,
      required: true,
      select: false,
    },
    authTag: {
      type: String,
      required: true,
      select: false,
    },
  },
  { timestamps: true },
);

CredentialSchema.index({ orgId: 1, name: 1 }, { unique: true });

export const Credential =
  mongoose.models.Credential ||
  mongoose.model<ICredential>("Credential", CredentialSchema);
