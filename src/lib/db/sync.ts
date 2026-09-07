import 'server-only';

import { and, eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db } from './index';
import { businesses, businessMembers, users } from './schema';

interface SyncActorParams {
  userId?: string | null;
  orgId?: string | null;
  orgRole?: string | null;
}

interface UpsertUserParams {
  clerkId: string;
  referralSource?: string | null;
  phoneNumber?: string | null;
}

interface UpsertBusinessParams {
  clerkId: string;
  businessType?: string | null;
  websiteUrl?: string | null;
  productCategory?: string | null;
  countryCode?: string | null;
}

interface UpsertBusinessMembershipParams {
  clerkMembershipId?: string | null;
  clerkUserId: string;
  clerkOrgId: string;
  role?: string | null;
}

function generateBusinessPublicId() {
  let entropy = '';
  while (entropy.length < 20) {
    entropy += randomBytes(16)
      .toString('base64url')
      .replace(/[^a-zA-Z0-9]/g, '');
  }
  return `bus_${entropy.slice(0, 20)}`;
}

export async function upsertUserRecord(params: string | UpsertUserParams) {
  const values =
    typeof params === 'string'
      ? {
          clerkId: params
        }
      : params;

  const set = {
    updatedAt: new Date(),
    ...(values.referralSource !== undefined ? { referralSource: values.referralSource } : {}),
    ...(values.phoneNumber !== undefined ? { phNumber: values.phoneNumber } : {})
  };

  const [user] = await db
    .insert(users)
    .values({
      clerkId: values.clerkId,
      referralSource: values.referralSource ?? null,
      phNumber: values.phoneNumber ?? null,
      updatedAt: new Date()
    })
    .onConflictDoUpdate({
      target: users.clerkId,
      set
    })
    .returning();

  return user;
}

export async function deleteUserRecord(clerkUserId: string) {
  await db.delete(users).where(eq(users.clerkId, clerkUserId));
}

export async function upsertBusinessRecord(params: UpsertBusinessParams) {
  const set = {
    updatedAt: new Date(),
    ...(params.businessType !== undefined ? { businessType: params.businessType } : {}),
    ...(params.websiteUrl !== undefined ? { websiteUrl: params.websiteUrl } : {}),
    ...(params.productCategory !== undefined ? { productCategory: params.productCategory } : {}),
    ...(params.countryCode !== undefined ? { countryCode: params.countryCode } : {})
  };

  const [business] = await db
    .insert(businesses)
    .values({
      clerkId: params.clerkId,
      publicId: generateBusinessPublicId(),
      businessType: params.businessType ?? null,
      websiteUrl: params.websiteUrl ?? null,
      productCategory: params.productCategory ?? null,
      countryCode: params.countryCode ?? null,
      updatedAt: new Date()
    })
    .onConflictDoUpdate({
      target: businesses.clerkId,
      set
    })
    .returning();

  return business;
}

export async function ensureBusinessRecord(clerkOrgId: string) {
  const existingBusiness = await db.query.businesses.findFirst({
    where: eq(businesses.clerkId, clerkOrgId)
  });

  if (existingBusiness) {
    return existingBusiness;
  }

  return upsertBusinessRecord({
    clerkId: clerkOrgId
  });
}

export async function deleteBusinessRecord(clerkOrgId: string) {
  await db.delete(businesses).where(eq(businesses.clerkId, clerkOrgId));
}

export async function upsertBusinessMembershipRecord(params: UpsertBusinessMembershipParams) {
  const [user, business] = await Promise.all([
    upsertUserRecord(params.clerkUserId),
    ensureBusinessRecord(params.clerkOrgId)
  ]);

  const values = {
    clerkMembershipId: params.clerkMembershipId ?? null,
    businessId: business.id,
    userId: user.id,
    role: params.role ?? 'org:member',
    updatedAt: new Date()
  };

  if (params.clerkMembershipId) {
    const [membership] = await db
      .insert(businessMembers)
      .values(values)
      .onConflictDoUpdate({
        target: businessMembers.clerkMembershipId,
        set: {
          businessId: business.id,
          userId: user.id,
          role: params.role ?? 'org:member',
          updatedAt: new Date()
        }
      })
      .returning();

    return membership;
  }

  const [membership] = await db
    .insert(businessMembers)
    .values(values)
    .onConflictDoUpdate({
      target: [businessMembers.businessId, businessMembers.userId],
      set: {
        role: params.role ?? 'org:member',
        updatedAt: new Date()
      }
    })
    .returning();

  return membership;
}

export async function deleteBusinessMembershipRecord(params: {
  clerkMembershipId?: string | null;
  clerkUserId?: string | null;
  clerkOrgId?: string | null;
}) {
  if (params.clerkMembershipId) {
    await db
      .delete(businessMembers)
      .where(eq(businessMembers.clerkMembershipId, params.clerkMembershipId));

    return;
  }

  if (!params.clerkUserId || !params.clerkOrgId) {
    return;
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, params.clerkUserId)
  });
  const business = await db.query.businesses.findFirst({
    where: eq(businesses.clerkId, params.clerkOrgId)
  });

  if (!user || !business) {
    return;
  }

  await db
    .delete(businessMembers)
    .where(and(eq(businessMembers.userId, user.id), eq(businessMembers.businessId, business.id)));
}

export async function syncSignedInActor(params: SyncActorParams) {
  if (!params.userId) {
    return;
  }

  await upsertUserRecord(params.userId);

  if (!params.orgId) {
    return;
  }

  await upsertBusinessMembershipRecord({
    clerkUserId: params.userId,
    clerkOrgId: params.orgId,
    role: params.orgRole ?? 'org:member'
  });
}
