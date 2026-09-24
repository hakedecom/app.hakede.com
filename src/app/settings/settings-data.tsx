import 'server-only';

import AccountSettingsPage from '@/features/settings/components/account-settings-page';
import { getLocalTotpStatus } from '@/features/security/local-totp';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
import { internalApiRequest } from '@/lib/internal-api';

export default async function SettingsData({
  userId,
  organizationId,
  canManageBusiness
}: {
  userId: string;
  organizationId: string | null;
  canManageBusiness: boolean;
}) {
  const [meResponse, totpState, businessSettings] = await Promise.all([
    internalApiRequest('/me'),
    getLocalTotpStatus(userId),
    getBusinessCheckoutSettings(organizationId)
  ]);

  if (!meResponse.ok) throw new Error(`Could not load user profile (HTTP ${meResponse.status})`);
  const me = (await meResponse.json()) as { phone_number?: string | null };

  return (
    <AccountSettingsPage
      initialPhoneNumber={me.phone_number ?? null}
      localTotpEnabled={totpState.enabled}
      businessSettings={businessSettings}
      canManageBusiness={canManageBusiness}
    />
  );
}
