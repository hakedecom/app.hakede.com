import PageContainer from '@/components/layout/page-container';
import ProductForm from '@/features/products/components/product-form';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('pages.products.createTitle') };
}

export default async function CreateProductPage() {
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.products.createTitle')}
      pageDescription={t('pages.products.createDescription')}
    >
      <ProductForm initialData={null} pageTitle={t('pages.products.createTitle')} />
    </PageContainer>
  );
}
