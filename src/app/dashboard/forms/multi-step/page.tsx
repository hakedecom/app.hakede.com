import PageContainer from '@/components/layout/page-container';
import FormsShowcasePage from '@/features/forms/components/forms-showcase-page';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('pages.forms.multiStepTitle')}
      pageDescription={t('pages.forms.multiStepDescription')}
    >
      <FormsShowcasePage />
    </PageContainer>
  );
}
