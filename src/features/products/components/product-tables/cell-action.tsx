'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import {
  archiveProductMutation,
  createProductMutation,
  restoreProductMutation
} from '../../api/mutations';
import { productKeys } from '../../api/queries';
import type { Product } from '../../api/types';
import { ProductShareSheet } from '../product-share-sheet';

interface CellActionProps {
  data: Product;
}

export function CellAction({ data }: CellActionProps) {
  const [open, setOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const archiveMutation = useMutation({
    ...archiveProductMutation,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success(t('forms.tableActions.archiveProductSuccess'));
      setOpen(false);
      router.refresh();
    },
    onError: () => {
      toast.error(t('forms.tableActions.archiveProductError'));
    }
  });

  const restoreMutation = useMutation({
    ...restoreProductMutation,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success(t('forms.tableActions.restoreProductSuccess'));
      router.refresh();
    },
    onError: () => toast.error(t('forms.tableActions.restoreProductError'))
  });

  const duplicateMutation = useMutation({
    ...createProductMutation,
    onSuccess: async (createdProduct: { id?: string }) => {
      await queryClient.invalidateQueries({ queryKey: productKeys.all });
      if (!createdProduct.id) {
        toast.error(t('forms.tableActions.duplicateProductError'));
        return;
      }

      router.push(`/dashboard/product/edit?id=${encodeURIComponent(createdProduct.id)}`);
    },
    onError: () => toast.error(t('forms.tableActions.duplicateProductError'))
  });

  const duplicateProduct = () => {
    duplicateMutation.mutate({
      name: `${data.name} (Copy)`,
      brand_id: data.brand_id ?? undefined,
      tax_category: data.tax_category,
      description: data.description ?? undefined,
      addon_ids: data.addon_ids ?? [],
      metadata: data.metadata ?? {},
      country_prices: data.country_prices,
      currency_prices: data.currency_prices,
      price: {
        type: data.product_type === 'subscription' ? 'recurring' : data.product_type,
        currency: data.currency,
        amount: Math.max(1, Math.round(data.price * 100)),
        discount_percent: data.discount_percent ?? 0,
        tax_inclusive: Boolean(data.tax_inclusive),
        purchasing_power_parity: Boolean(data.purchasing_power_parity),
        pay_what_you_want: Boolean(data.pay_what_you_want),
        suggested_amount: data.suggested_amount,
        payment_frequency_count: data.payment_frequency_count,
        payment_frequency_interval: data.payment_frequency_interval,
        subscription_period_count: data.subscription_period_count,
        subscription_period_interval: data.subscription_period_interval,
        trial_period_days: data.trial_period_days,
        trial_amount: data.trial_amount,
        pricing_mode: data.pricing_mode
      }
    });
  };

  const copyProductId = async () => {
    try {
      await navigator.clipboard.writeText(data.id);
      toast.success(t('common.copied'));
    } catch {
      toast.error(t('common.copyFailed'));
    }
  };

  if (data.status === 'archived') {
    return (
      <LoadingButton
        variant='secondary'
        size='sm'
        loading={restoreMutation.isPending}
        onClick={() => restoreMutation.mutate(data.id)}
      >
        {t('forms.tableActions.restore')}
      </LoadingButton>
    );
  }

  return (
    <>
      <ProductShareSheet product={data} open={shareOpen} onOpenChange={setShareOpen} />
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={() => archiveMutation.mutate(data.id)}
        loading={archiveMutation.isPending}
        title={t('forms.tableActions.archiveProductTitle')}
        description={t('forms.tableActions.archiveProductDescription')}
        confirmLabel={t('forms.tableActions.archive')}
      />
      <div className='flex items-center justify-center gap-2'>
        <Button variant='secondary' size='sm' onClick={() => setShareOpen(true)}>
          {t('forms.tableActions.share')}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            render={
              <Button
                variant='outline'
                size='icon-sm'
                aria-label={t('common.openMenu')}
                className='border-border/70 bg-transparent text-muted-foreground shadow-none hover:border-primary/30 hover:bg-primary/10 hover:text-primary focus-visible:border-primary/40 focus-visible:ring-primary/20'
              />
            }
          >
            <span className='sr-only'>{t('common.openMenu')}</span>
            <Icons.ellipsis className='h-4 w-4' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-56 min-w-56'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('common.actions')}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() =>
                  router.push(`/dashboard/product/edit?id=${encodeURIComponent(data.id)}`)
                }
              >
                <Icons.edit className='mr-2 h-4 w-4' /> {t('forms.tableActions.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={duplicateMutation.isPending} onClick={duplicateProduct}>
                <Icons.copy className='mr-2 h-4 w-4' /> {t('forms.tableActions.duplicate')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={copyProductId}>
                <Icons.copy className='mr-2 h-4 w-4' /> {t('forms.tableActions.copyProductId')}
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <Icons.arrowRight className='mr-2 h-4 w-4' /> {t('forms.tableActions.copyToLive')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpen(true)}>
                <Icons.product className='mr-2 h-4 w-4' /> {t('forms.tableActions.archiveProduct')}
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <Icons.externalLink className='mr-2 h-4 w-4' /> {t('forms.tableActions.preview')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
