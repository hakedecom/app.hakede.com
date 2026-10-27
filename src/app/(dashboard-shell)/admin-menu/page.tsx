import PageContainer from '@/components/layout/page-container';
import { requireHakedeEmailAccess } from '@/features/auth/server/hakede-access';
import AdminMenuSettings from './admin-menu-settings';
import { cookies } from 'next/headers';

export default async function AdminMenuPage() {
  await requireHakedeEmailAccess();
  const showElementsNav = (await cookies()).get('hakede_show_elements_nav')?.value !== '0';

  return (
    <PageContainer pageTitle='Admin'>
      <AdminMenuSettings showElementsNav={showElementsNav} />
    </PageContainer>
  );
}
