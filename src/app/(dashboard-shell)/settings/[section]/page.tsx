import PageContainer from '@/components/layout/page-container';
import { currentUser, auth } from '@clerk/nextjs/server';
import { getLocalTotpStatus } from '@/features/security/local-totp';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
import AccountSettingsPage from '@/features/settings/components/account-settings-page';
import { BusinessSettingsPanel } from '@/features/settings/components/business-settings-panel';
import { CommunicationSettingsPanel } from '@/features/settings/components/communication-settings-panel';
import { PaymentMethodsSettingsPanel } from '@/features/settings/components/payment-methods-settings-panel';
import { RecoverySettingsPanel } from '@/features/settings/components/recovery-settings-panel';
import { SubscriptionSettingsPanel } from '@/features/settings/components/subscription-settings-panel';
import { getSettingsDirectoryItem } from '@/features/settings/settings-directory-config';
import { getServerI18n } from '@/i18n/server';
import { internalApiRequest } from '@/lib/internal-api';
import { notFound } from 'next/navigation';

interface SettingsSectionPageProps {
  params: Promise<{ section: string }>;
}

const CONNECTED_SECTIONS = new Set([
  'account',
  'business',
  'storefront',
  'dispute-resolution',
  'pricing',
  'tracking-integrations',
  'subscriptions',
  'payment-methods',
  'communication',
  'revenue-recovery'
]);

export default async function SettingsSectionPage({ params }: SettingsSectionPageProps) {
  const { section } = await params;
  const item = getSettingsDirectoryItem(section);

  if (!item) notFound();

  const { t } = await getServerI18n();
  const pageTitle = t(item.titleKey);
  const pageDescription = t(item.descriptionKey);

  if (!CONNECTED_SECTIONS.has(section)) {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        {null}
      </PageContainer>
    );
  }

  const authObject = await auth();
  if (!authObject.userId) notFound();

  const canManageBusiness = authObject.orgRole === 'org:admin';
  const businessSettings = await getBusinessCheckoutSettings(authObject.orgId ?? null);

  if (section === 'business') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <BusinessSettingsPanel
          initialSettings={businessSettings}
          canManage={canManageBusiness}
          view='business'
        />
      </PageContainer>
    );
  }

  if (section === 'pricing') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <BusinessSettingsPanel
          initialSettings={businessSettings}
          canManage={canManageBusiness}
          view='pricing'
        />
      </PageContainer>
    );
  }

  if (section === 'storefront') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <BusinessSettingsPanel
          initialSettings={businessSettings}
          canManage={canManageBusiness}
          view='storefront'
        />
      </PageContainer>
    );
  }

  if (section === 'tracking-integrations') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <BusinessSettingsPanel
          initialSettings={businessSettings}
          canManage={canManageBusiness}
          view='tracking'
        />
      </PageContainer>
    );
  }

  if (section === 'dispute-resolution') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <BusinessSettingsPanel
          initialSettings={businessSettings}
          canManage={canManageBusiness}
          view='disputes'
        />
      </PageContainer>
    );
  }

  if (section === 'subscriptions') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <SubscriptionSettingsPanel
          canManage={canManageBusiness}
          initialSettings={{
            allowMultipleSubscriptions: businessSettings.allowMultipleSubscriptions,
            preventTrialMisuse: businessSettings.preventTrialMisuse,
            allowSubscriptionUpdates: businessSettings.allowSubscriptionUpdates,
            collectPlanChangeByPaymentLink: businessSettings.collectPlanChangeByPaymentLink,
            allowImmediateCancellation: businessSettings.allowImmediateCancellation,
            allowCancellationAtNextBillingDate: businessSettings.allowCancellationAtNextBillingDate,
            allowSubscriptionPause: businessSettings.allowSubscriptionPause,
            billUsageAtPause: businessSettings.billUsageAtPause,
            subscriptionGracePeriod: businessSettings.subscriptionGracePeriod
          }}
        />
      </PageContainer>
    );
  }

  if (section === 'payment-methods') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <PaymentMethodsSettingsPanel
          initialMethods={businessSettings.paymentMethods}
          canManage={canManageBusiness}
        />
      </PageContainer>
    );
  }

  if (section === 'communication') {
    const user = await currentUser();
    const ownerEmail = user?.primaryEmailAddress?.emailAddress ?? '';

    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <CommunicationSettingsPanel
          ownerEmail={ownerEmail}
          initialRecipients={businessSettings.communicationRecipients}
        />
      </PageContainer>
    );
  }

  if (section === 'revenue-recovery') {
    return (
      <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
        <RecoverySettingsPanel initialSettings={businessSettings.recoverySettings} />
      </PageContainer>
    );
  }

  const [meResponse, totpState] = await Promise.all([
    internalApiRequest('/me'),
    getLocalTotpStatus(authObject.userId)
  ]);
  if (!meResponse.ok) throw new Error(`Could not load user profile (HTTP ${meResponse.status})`);
  const me = (await meResponse.json()) as { phone_number?: string | null };

  return (
    <PageContainer pageTitle={pageTitle} pageDescription={pageDescription}>
      <AccountSettingsPage
        initialPhoneNumber={me.phone_number ?? null}
        localTotpEnabled={totpState.enabled}
        businessSettings={businessSettings}
        canManageBusiness={canManageBusiness}
        hideNavigation
      />
    </PageContainer>
  );
}
