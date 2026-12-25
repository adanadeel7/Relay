import crypto from "crypto";
import { Request, Response } from "express";
import { Types } from "mongoose";
import { Membership } from "../models/Membership.models";
import { Organization } from "../models/Organization.models";
import { CreateOrgInput } from "../schemas/org.schema";
import type { AuthContext, OrgContext } from "../middlewares/auth.middleware";

interface PopulatedOrg { 
_id: Types.ObjectId;
  name: string;
  slug: string;
}

interface PopulatedUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
}

function generateOrgSlug(name: string): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "org";

  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base}-${suffix}`;
}

export async function listMyOrgsHandler(_req: Request, res: Response) { 
    const { userId } = res.locals.auth;

    const memberships = await Membership.find({ userId })
    .populate<{ orgId: PopulatedOrg | null }>("orgId", "name slug")
    .lean();

    const organizations = memberships
    .filter((m): m is typeof m & { orgId: PopulatedOrg } => m.orgId !== null)
    .map((m) => ({
      id: m.orgId._id.toString(),
      name: m.orgId.name,
      slug: m.orgId.slug,
      role: m.role,
    }));

    return res.status(200).json({ organizations });
}

export async function createOrgHandler(_req: Request, res: Response) {
  const { name, slug } = res.locals.validated.body as CreateOrgInput;
  const { userId } = res.locals.auth;

  const finalSlug = slug ?? generateOrgSlug(name);

  const org = await Organization.create({
    name,
    slug: finalSlug,
    author: userId,
  });

  await Membership.create({
    userId,
    orgId: org._id,
    role: "owner",
  });

  return res.status(201).json({
    organization: {
      id: org._id.toString(),
      name: org.name,
      slug: org.slug,
      role: "owner",
    },
  });
}


export async function listOrgMembersHandler(_req: Request, res: Response) {
  const { orgId } = res.locals.org as OrgContext;

  const memberships = await Membership.find({ orgId })
    .populate<{ userId: PopulatedUser | null }>("userId", "name email")
    .lean();

  const members = memberships
    .filter((m): m is typeof m & { userId: PopulatedUser } => m.userId !== null)
    .map((m) => ({
      id: m.userId._id.toString(),
      name: m.userId.name,
      email: m.userId.email,
      role: m.role,
    }));

  return res.status(200).json({ members });
}