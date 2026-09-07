import 'server-only';

import { db } from '@/lib/db';
import { businesses } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

const BUSINESS_PUBLIC_ID_PATTERN = /^bus_[A-Za-z0-9]{20}$/;

/**
 * Resolves the support-facing ID shared by merchants. Call this only after
 * the caller has passed platform-admin authorization in its own boundary.
 */
export async function findBusinessByPublicId(publicId: string) {
  const normalizedId = publicId.trim();
  if (!BUSINESS_PUBLIC_ID_PATTERN.test(normalizedId)) return null;

  return db.query.businesses.findFirst({
    where: eq(businesses.publicId, normalizedId)
  });
}

export function isBusinessPublicId(value: string) {
  return BUSINESS_PUBLIC_ID_PATTERN.test(value.trim());
}
