import PageContainer from '@/components/layout/page-container';
import AdvancedFormPatterns from '@/features/forms/components/advanced-form-patterns';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('pages.forms.advancedTitle')}
      pageDescription={t('pages.forms.advancedDescription')}
    >
      <AdvancedFormPatterns />
    </PageContainer>
  );
}
