import PageContainer from '@/components/layout/page-container';
import ProductForm from '@/features/products/components/product-form';
import {
  getProductByIdServer,
  getProductImageServer
} from '@/features/products/api/server-service';
import { getServerI18n } from '@/i18n/server';

type PageProps = { searchParams: Promise<{ id?: string }> };

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('pages.products.createTitle') };
}

export default async function DuplicateProductPage({ searchParams }: PageProps) {
  const { id } = await searchParams;
  const { t } = await getServerI18n();

  if (!id) return null;

  const [product, image] = await Promise.all([getProductByIdServer(id), getProductImageServer(id)]);
  const duplicateProduct = {
    ...product,
    name: `${product.name} (Copy)`,
    ...(image && {
      image_data: image.imageData,
      image_content_type: image.contentType
    })
  };

  return (
    <PageContainer
      pageTitle={t('pages.products.createTitle')}
      pageDescription={t('pages.products.createDescription')}
    >
      <ProductForm
        initialData={duplicateProduct}
        duplicate
        pageTitle={t('pages.products.createTitle')}
      />
    </PageContainer>
  );
}
