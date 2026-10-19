import PageContainer from '@/components/layout/page-container';
import DiscountForm from '@/features/discounts/components/discount-form';
import type { Metadata } from 'next';
import { getServerI18n } from '@/i18n/server';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t('pages.discounts.createTitle') };
}

export default async function NewDiscountPage() {
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.discounts.createTitle')}
      pageDescription={t('pages.discounts.createDescription')}
      pageHeaderAction={
        <div className='flex gap-2'>
          <Link
            href='/dashboard/sales/discounts'
            className={cn(buttonVariants({ variant: 'outline' }), 'h-9')}
          >
            {t('pages.discounts.back')}
          </Link>
          <Button type='submit' form='discount-form' className='h-9'>
            {t('pages.discounts.create')}
          </Button>
        </div>
      }
    >
      <DiscountForm initialData={null} />
    </PageContainer>
  );
}
