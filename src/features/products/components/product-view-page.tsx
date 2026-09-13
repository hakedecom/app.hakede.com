'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import type { Product } from '../api/types';
import { notFound } from 'next/navigation';
import ProductForm from './product-form';
import { productByIdOptions } from '../api/queries';
import { useI18n } from '@/i18n/provider';

type TProductViewPageProps = {
  productId: string;
};

export default function ProductViewPage({ productId }: TProductViewPageProps) {
  const { t } = useI18n();

  if (productId === 'new') {
    return <ProductForm initialData={null} pageTitle={t('pages.products.createTitle')} />;
  }

  return <EditProductView productId={productId} />;
}

function EditProductView({ productId }: { productId: string }) {
  const { t } = useI18n();
  const { data } = useSuspenseQuery(productByIdOptions(productId));

  if (!data) {
    notFound();
  }

  return <ProductForm initialData={data as Product} pageTitle={t('pages.products.editTitle')} />;
}
