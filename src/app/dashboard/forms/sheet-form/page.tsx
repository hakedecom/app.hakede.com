import PageContainer from '@/components/layout/page-container';
import SheetFormDemo from '@/features/forms/components/sheet-form-demo';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

export default async function Page() {
  const { t } = await getServerI18n();

  return (
    <PageContainer
      pageTitle={t('pages.forms.sheetTitle')}
      pageDescription={t('pages.forms.sheetDescription')}
    >
      <SheetFormDemo />
    </PageContainer>
  );
}
