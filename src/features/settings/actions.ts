'use server';

import { captureServerSecurityEvent, reportServerError } from '@/lib/error-reporting';
import {
  beginLocalTotpEnrollment,
  confirmLocalTotpEnrollment,
  getLocalTotpStatus
} from '@/features/security/local-totp';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { createSystemNotification } from '@/features/notifications/server';
import { getServerI18n } from '@/i18n/server';
import { auth } from '@clerk/nextjs/server';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { headers } from 'next/headers';
import { z } from 'zod';
import { internalApiRequest } from '@/lib/internal-api';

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

  try {
    const imageBytes =
      image instanceof File && image.size > 0
        ? Buffer.from(await image.arrayBuffer()).toString('base64')
        : '';
    const response = await internalApiRequest('/me', {
      method: 'PATCH',
      body: JSON.stringify({
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        phoneNumber: phone?.number ?? '',
        removeProfileImage: parsed.data.removeProfileImage,
        profileImageData:
          imageBytes && image instanceof File ? `data:${image.type};base64,${imageBytes}` : '',
        profileImageType: image instanceof File ? image.type : ''
      })
    });
    if (!response.ok) return { ok: false, code: 'UNKNOWN' as const };

    return { ok: true as const, phoneNumber: phone?.number ?? null };
  } catch (error) {
    reportServerError(error, 'settings.personal.update');
    return { ok: false, code: 'UNKNOWN' as const };
  }
}

export async function disableLocalTotp(input: { token?: string; recoveryCode?: string } = {}) {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const };

  try {
    const { t } = await getServerI18n();

    const response = await internalApiRequest('/security/totp/disable', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    if (!response.ok) {
      return {
        ok: false as const,
        code:
          response.status === 429
            ? ('RATE_LIMITED' as const)
            : response.status === 422
              ? ('INVALID_CODE' as const)
              : ('UNKNOWN' as const)
      };
    }

    const sideEffects = await Promise.allSettled([
      createSystemNotification({
        userId: userId,
        title: t('settings.security.totp.disabledNoticeTitle'),
        body: t('settings.security.totp.disabledNoticeBody'),
        href: '/settings'
      }),
      captureServerSecurityEvent('local_totp_disabled', {
        clerkUserId: userId,
        sessionIdPresent: true
      })
    ]);
    for (const effect of sideEffects) {
      if (effect.status === 'rejected') {
        reportServerError(effect.reason, 'settings.totp.disable.side-effect');
      }
    }

    return { ok: true as const };
  } catch (error) {
    reportServerError(error, 'settings.totp.disable');
    return { ok: false as const };
  }
}

export async function getLocalTotpSettingsState() {
  const { userId } = await auth();
  if (!userId) return { enabled: false, pending: false, pendingExpiresAt: null };

  return getLocalTotpStatus(userId);
}

export async function beginLocalTotpSetup() {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
  if (
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: userId,
      sessionId,
      headers: await headers()
    }))
  ) {
    return { ok: false as const, code: 'UNAUTHORIZED' as const };
  }

  try {
    const profileResponse = await internalApiRequest('/me');
    const profile = profileResponse.ok
      ? ((await profileResponse.json()) as { email?: string })
      : {};
    const accountName = profile.email ?? userId;
    const setup = await beginLocalTotpEnrollment({
      clerkUserId: userId,
      accountName
    });

    return {
      ok: true as const,
      setup
    };
  } catch (error) {
    reportServerError(error, 'settings.totp.begin');
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function completeLocalTotpSetup(token: string) {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
  if (
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: userId,
      sessionId,
      headers: await headers()
    }))
  ) {
    return { ok: false as const, code: 'UNAUTHORIZED' as const };
  }

  try {
    const result = await confirmLocalTotpEnrollment({
      clerkUserId: userId,
      sessionId,
      token
    });

    if (!result.ok) {
      return {
        ok: false as const,
        code: result.code,
        retryAfterSeconds: result.retryAfterSeconds
      };
    }

    return {
      ok: true as const,
      recoveryCodes: result.recoveryCodes
    };
  } catch (error) {
    reportServerError(error, 'settings.totp.complete');
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}
