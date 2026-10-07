import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import EntitlementsPage from '@/features/entitlements/components/entitlements-page';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t('pages.entitlements.metadataTitle') };
}

export default function Page() {
  return (
    <PageContainer>
      <EntitlementsPage />
    </PageContainer>
  );
}
