import PageContainer from '@/components/layout/page-container';
import MeterForm from '@/features/meters/components/meter-form';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('pages.products.newMeter') };
}

export default async function CreateMeterPage() {
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.products.newMeter')}
      pageDescription={t('pages.products.newMeterDescription')}
    >
      <MeterForm />
    </PageContainer>
  );
}
