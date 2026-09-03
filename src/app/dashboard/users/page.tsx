import PageContainer from '@/components/layout/page-container';
import { UserFormSheetTrigger } from '@/features/users/components/user-form-sheet';
import UserListingPage from '@/features/users/components/user-listing';
import { usersInfoContent } from '@/features/users/info-content';
import { getServerI18n } from '@/i18n/server';
import { searchParamsCache } from '@/lib/searchparams';
import type { Metadata } from 'next';
import type { SearchParams } from 'nuqs/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function UsersPage(props: PageProps) {
  const [searchParams, { t }] = await Promise.all([props.searchParams, getServerI18n()]);
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle={t('pages.users.title')}
      pageDescription={t('pages.users.description')}
      infoContent={usersInfoContent}
      pageHeaderAction={<UserFormSheetTrigger />}
    >
      <UserListingPage />
    </PageContainer>
  );
}
