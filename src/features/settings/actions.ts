'use server';

import { upsertUserRecord } from '@/lib/db/sync';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { headers } from 'next/headers';
import { z } from 'zod';

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const allowedProfileImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const personalDetailsSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phoneNumber: z.string().trim().max(32),
  phoneCountryCode: z.string().regex(/^[A-Z]{2}$/),
  removeProfileImage: z.boolean()
});

function hasSupportedImageSignature(bytes: Uint8Array) {
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  return isJpeg || isPng || isWebp;
}

export async function updatePersonalDetails(formData: FormData) {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false, code: 'UNAUTHORIZED' as const };
  if (
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: userId,
      sessionId,
      headers: await headers()
    }))
  ) {
    return { ok: false, code: 'UNAUTHORIZED' as const };
  }

  const parsed = personalDetailsSchema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    phoneNumber: formData.get('phoneNumber'),
    phoneCountryCode: formData.get('phoneCountryCode'),
    removeProfileImage: formData.get('removeProfileImage') === 'true'
  });
  if (!parsed.success) return { ok: false, code: 'INVALID_DETAILS' as const };

  const phone = parsed.data.phoneNumber
    ? parsePhoneNumberFromString(parsed.data.phoneNumber)
    : null;
  if (
    parsed.data.phoneNumber &&
    (!phone?.isValid() || phone.country !== parsed.data.phoneCountryCode)
  ) {
    return { ok: false, code: 'INVALID_PHONE' as const };
  }

  const image = formData.get('profileImage');
  if (image instanceof File && image.size > 0) {
    if (image.size > MAX_PROFILE_IMAGE_BYTES || !allowedProfileImageTypes.has(image.type)) {
      return { ok: false, code: 'INVALID_IMAGE' as const };
    }

    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!hasSupportedImageSignature(bytes)) return { ok: false, code: 'INVALID_IMAGE' as const };
  }

  const clerk = await clerkClient();
  await clerk.users.updateUser(userId, {
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName
  });

  if (image instanceof File && image.size > 0) {
    await clerk.users.updateUserProfileImage(userId, { file: image });
  } else if (parsed.data.removeProfileImage) {
    await clerk.users.deleteUserProfileImage(userId);
  }

  await upsertUserRecord({ clerkId: userId, phoneNumber: phone?.number ?? null });

  return { ok: true as const, phoneNumber: phone?.number ?? null };
}
