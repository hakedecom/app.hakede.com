import IconsViewPage from '@/features/elements/components/icons-view-page';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

export default function Page() {
  return <IconsViewPage />;
}
