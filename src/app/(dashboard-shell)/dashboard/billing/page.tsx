'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PageContainer from '@/components/layout/page-container';
import { billingInfoContent } from '@/config/infoconfig';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { PricingTable, useOrganization } from '@clerk/nextjs';

export default function BillingPage() {
  const { organization, isLoaded } = useOrganization();
  const { t } = useI18n();

  return (
    <PageContainer
      isLoading={!isLoaded}
      access={!!organization}
      accessFallback={
        <div className='flex min-h-[400px] items-center justify-center'>
          <div className='space-y-2 text-center'>
            <h2 className='text-2xl font-semibold'>{t('pages.billing.noOrganizationTitle')}</h2>
            <p className='text-muted-foreground'>{t('pages.billing.noOrganizationDescription')}</p>
          </div>
        </div>
      }
      infoContent={billingInfoContent}
      pageTitle={t('pages.billing.title')}
      pageDescription={t('pages.billing.description', { name: organization?.name ?? 'Hakede' })}
    >
      <div className='space-y-6'>
        <Alert>
          <Icons.info className='h-4 w-4' />
          <AlertDescription>{t('pages.billing.info')}</AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>{t('pages.billing.availablePlans')}</CardTitle>
            <CardDescription>{t('pages.billing.availablePlansDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='mx-auto max-w-4xl'>
              <PricingTable for='organization' />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
