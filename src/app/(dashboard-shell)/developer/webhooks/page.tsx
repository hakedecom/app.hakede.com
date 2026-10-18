import PageContainer from '@/components/layout/page-container';
import { getServerI18n } from '@/i18n/server';

export default async function Page() {
  const { t } = await getServerI18n();
  return (
    <PageContainer pageTitle='Webhooks' pageDescription={t('localizedMisc.webhooksDescription')}>
      <p className='text-muted-foreground'>{t('localizedMisc.webhooksComingSoon')}</p>
    </PageContainer>
  );
}
