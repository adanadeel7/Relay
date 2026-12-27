import { Request, Response } from "express";
import { Credential } from "../models/Credential.models";
import { encryptSecret } from "../utils/encryption";
import { AppError } from "../errors/AppErrors";
import type { OrgContext } from "../middlewares/auth.middleware";
import type {
  CreateCredentialInput,
  CredentialIdParam,
  UpdateCredentialInput,
} from "../schemas/credentials.schema";

export const listCredentials = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;

  const credentials = await Credential.find({ orgId })
    .select("_id name type createdAt updatedAt")
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({ credentials });
};

export const createCredential = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { name, type, data } =
    res.locals.validated.body as CreateCredentialInput;

  const { encryptedData, iv, authTag } = encryptSecret(data);

  const doc = await Credential.create({
    orgId,
    name,
    type,
    encryptedData,
    iv,
    authTag,
  });

  return res.status(201).json({
    credential: {
      id: doc._id,
      name: doc.name,
      type: doc.type,
      createdAt: doc.createdAt,
    },
  });
};

export const updateCredential = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as CredentialIdParam;
  const body = res.locals.validated.body as UpdateCredentialInput;

  const updateData: Record<string, unknown> = {};
  if (body.name) updateData.name = body.name;
  if (body.data) {
    Object.assign(updateData, encryptSecret(body.data));
  }

  const updated = await Credential.findOneAndUpdate(
    { _id: id, orgId },
    { $set: updateData },
    { new: true, runValidators: true },
  )
    .select("_id name type createdAt updatedAt")
    .lean();

  if (!updated) {
    throw new AppError("Credential not found", 404, "CREDENTIAL_NOT_FOUND");
  }

  return res.status(200).json({ credential: updated });
};

export const deleteCredential = async (_req: Request, res: Response) => {
  const { orgId } = res.locals.org as OrgContext;
  const { id } = res.locals.validated.params as CredentialIdParam;

  const deleted = await Credential.findOneAndDelete({ _id: id, orgId });

  if (!deleted) {
    throw new AppError("Credential not found", 404, "CREDENTIAL_NOT_FOUND");
  }

  return res.status(204).send();
};
