'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import type { Product, ProductsResponse } from '@/features/products/api/types';
import { useI18n } from '@/i18n/provider';
import { useOrganization } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useEffect, useMemo, useState } from 'react';

type Brand = { id: string; name: string; primary?: boolean };
type CheckoutGroup = { id: string; name: string; productIds: string[]; enabled: boolean };
type BehaviorOption = { value: string; label: string; description: string };

function BehaviorDropdown({
  value,
  options,
  onValueChange
}: {
  value: string;
  options: BehaviorOption[];
  onValueChange: (value: string) => void;
}) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type='button'
            className='border-input bg-background flex h-10 w-full items-center justify-between rounded-md border px-3 text-left text-sm'
          />
        }
      >
        <span className='truncate'>{selected.label}</span>
        <Icons.chevronDown className='text-muted-foreground size-4 shrink-0' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='w-(--anchor-width) p-1'>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => onValueChange(option.value)}
            className='h-auto items-start py-2 pl-7 pr-3'
          >
            <span className='flex min-w-0 flex-col gap-0.5'>
              <span className='font-medium'>{option.label}</span>
              <span className='text-muted-foreground text-xs leading-4'>{option.description}</span>
            </span>
            {option.value === value && <Icons.check className='absolute left-2 top-3 size-4' />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function CollectionCreatePage({ title }: { title: string }) {
  const { t } = useI18n();
  const { organization } = useOrganization();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [draftSelectedProductIds, setDraftSelectedProductIds] = useState<string[]>([]);
  const [checkoutGroups, setCheckoutGroups] = useState<CheckoutGroup[]>([
    { id: 'default', name: 'Default group', productIds: [], enabled: true }
  ]);
  const [disabledProductIds, setDisabledProductIds] = useState<string[]>([]);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [previewGroupId, setPreviewGroupId] = useState('');
  const [previewProductId, setPreviewProductId] = useState('');
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [imageName, setImageName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [upgradeStart, setUpgradeStart] = useState('inherit_immediately');
  const [upgradeCharge, setUpgradeCharge] = useState('inherit_difference');
  const [downgradeStart, setDowngradeStart] = useState('inherit_next_billing_date');
  const [downgradeCharge, setDowngradeCharge] = useState('inherit_difference');
  const [paymentFailure, setPaymentFailure] = useState('inherit_apply_change');
  const [loading, setLoading] = useState(true);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showValidation, setShowValidation] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview('');
      return;
    }
    const previewURL = URL.createObjectURL(imageFile);
    setImagePreview(previewURL);
    return () => URL.revokeObjectURL(previewURL);
  }, [imageFile]);

  useEffect(() => {
    void Promise.allSettled([
      fetch('/api/products?limit=100').then(async (response) => {
        if (!response.ok) throw new Error('Could not load products');
        return (await response.json()) as ProductsResponse;
      }),
      fetch('/api/business/brands').then(async (response) => {
        if (!response.ok) throw new Error('Could not load brands');
        return (await response.json()) as { items: Brand[] };
      })
    ])
      .then(([productsResult, brandsResult]) => {
        if (productsResult.status === 'fulfilled') {
          setProducts(productsResult.value.items ?? []);
        } else {
          setError(t('pages.collections.productsLoadError'));
        }
        if (brandsResult.status === 'fulfilled') {
          const loadedBrands = brandsResult.value.items ?? [];
          const primaryBrand = loadedBrands.find((brand) => brand.primary);
          setBrands([
            {
              id: '__primary_business__',
              name: organization?.name ?? primaryBrand?.name ?? t('pages.products.primaryBusiness'),
              primary: true
            },
            ...loadedBrands.filter((brand) => !brand.primary)
          ]);
          setBrandId('__primary_business__');
        } else {
          setError(t('pages.collections.brandsLoadError'));
        }
      })
      .finally(() => {
        setLoading(false);
        setBrandsLoading(false);
      });
  }, [organization?.name, t]);

  const selectedProducts = useMemo(
    () =>
      selectedProductIds
        .map((id) => products.find((product) => product.id === id))
        .filter(Boolean) as Product[],
    [products, selectedProductIds]
  );
  const draftSelectedProducts = useMemo(
    () =>
      draftSelectedProductIds
        .map((id) => products.find((product) => product.id === id))
        .filter(Boolean) as Product[],
    [products, draftSelectedProductIds]
  );
  const availableProducts = products.filter(
    (product) => !draftSelectedProductIds.includes(product.id)
  );
  const previewGroups = checkoutGroups.filter(
    (group) => group.enabled && (group.id !== 'default' || group.productIds.length > 0)
  );
  const previewGroup =
    previewGroups.find((group) => group.id === previewGroupId) ?? previewGroups[0];
  const previewProducts = previewGroup?.productIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product && !disabledProductIds.includes(product.id)) as
    | Product[]
    | undefined;
  const previewProduct =
    previewProducts?.find((product) => product.id === previewProductId) ?? previewProducts?.[0];
  const previewSubtotal = Number(previewProduct?.price ?? 0);
  const previewTax = previewSubtotal * 0.1;
  const activeGroupCount = checkoutGroups.filter((group) => group.enabled).length;
  const planStartOptions = [
    {
      value: 'inherit_immediately',
      label: t('pages.collections.inheritImmediately'),
      description: t('pages.collections.inheritImmediatelyDescription')
    },
    {
      value: 'immediately',
      label: t('pages.collections.immediately'),
      description: t('pages.collections.immediatelyDescription')
    },
    {
      value: 'next_billing_date',
      label: t('pages.collections.nextBillingDate'),
      description: t('pages.collections.nextBillingDateDescription')
    }
  ];
  const downgradePlanStartOptions = [
    {
      value: 'inherit_next_billing_date',
      label: t('pages.collections.inheritNextBillingDate'),
      description: t('pages.collections.inheritNextBillingDateDescription')
    },
    planStartOptions[1],
    planStartOptions[2]
  ];
  const chargeOptions = [
    {
      value: 'inherit_difference',
      label: t('pages.collections.inheritDifference'),
      description: t('pages.collections.inheritDifferenceDescription')
    },
    {
      value: 'prorated_immediately',
      label: t('pages.collections.proratedImmediately'),
      description: t('pages.collections.proratedImmediatelyDescription')
    },
    {
      value: 'full_immediately',
      label: t('pages.collections.fullImmediately'),
      description: t('pages.collections.fullImmediatelyDescription')
    },
    {
      value: 'difference_immediately',
      label: t('pages.collections.differenceImmediately'),
      description: t('pages.collections.differenceImmediatelyDescription')
    },
    {
      value: 'do_not_bill',
      label: t('pages.collections.doNotBill'),
      description: t('pages.collections.doNotBillDescription')
    }
  ];
  const paymentFailureOptions = [
    {
      value: 'inherit_apply_change',
      label: t('pages.collections.inheritApplyChange'),
      description: t('pages.collections.inheritApplyChangeDescription')
    },
    {
      value: 'prevent_change',
      label: t('pages.collections.preventChange'),
      description: t('pages.collections.preventChangeDescription')
    },
    {
      value: 'apply_change',
      label: t('pages.collections.applyChange'),
      description: t('pages.collections.applyChangeDescription')
    }
  ];

  function commitSelectedProducts(productIds: string[]) {
    setSelectedProductIds(productIds);
    setCheckoutGroups((current) => {
      const selected = new Set(productIds);
      const existing = current.map((group) => ({
        ...group,
        productIds: group.productIds.filter((id) => selected.has(id))
      }));
      const grouped = new Set(existing.flatMap((group) => group.productIds));
      const newProducts = productIds.filter((id) => !grouped.has(id));
      return existing.map((group, index) =>
        index === 0 ? { ...group, productIds: [...group.productIds, ...newProducts] } : group
      );
    });
  }

  function removeProduct(productId: string) {
    commitSelectedProducts(selectedProductIds.filter((id) => id !== productId));
    setDisabledProductIds((current) => current.filter((id) => id !== productId));
  }

  function getEnabledProductIds(groups = checkoutGroups, disabledIds = disabledProductIds) {
    const disabled = new Set(disabledIds);
    return groups
      .filter((group) => group.enabled)
      .flatMap((group) => group.productIds)
      .filter((id) => !disabled.has(id));
  }

  function setProductEnabled(productId: string, enabled: boolean) {
    const nextDisabledProductIds = enabled
      ? disabledProductIds.filter((id) => id !== productId)
      : [...disabledProductIds, productId];
    if (!enabled && getEnabledProductIds().length <= 1) {
      toast.error(t('pages.collections.atLeastOneEnabledProduct'));
      return;
    }
    setError('');
    setDisabledProductIds(nextDisabledProductIds);
    setCheckoutGroups((current) => {
      const remainingEnabledProducts = getEnabledProductIds(current, nextDisabledProductIds);
      return current.map((group) => {
        const allProductsDisabled =
          group.productIds.length > 0 &&
          group.productIds.every((id) => nextDisabledProductIds.includes(id));
        const shouldDisableGroup =
          !enabled &&
          group.enabled &&
          allProductsDisabled &&
          remainingEnabledProducts.some((id) => !group.productIds.includes(id));
        const shouldEnableGroup = enabled && !group.enabled && group.productIds.includes(productId);
        return shouldDisableGroup || shouldEnableGroup
          ? { ...group, enabled: shouldEnableGroup }
          : group;
      });
    });
  }

  function setGroupEnabled(groupId: string, enabled: boolean) {
    if (!enabled) {
      const remainingEnabledProducts = getEnabledProductIds().filter((productId) => {
        const group = checkoutGroups.find((item) => item.productIds.includes(productId));
        return group?.id !== groupId;
      });
      if (remainingEnabledProducts.length === 0) {
        toast.error(t('pages.collections.atLeastOneEnabledProduct'));
        return;
      }
      if (activeGroupCount <= 1) {
        toast.error(t('pages.collections.atLeastOneEnabledGroup'));
        return;
      }
    }
    setError('');
    setCheckoutGroups((current) =>
      current.map((group) => (group.id === groupId ? { ...group, enabled } : group))
    );
  }

  function createCheckoutGroup() {
    setCheckoutGroups((current) => [
      ...current,
      { id: `group-${Date.now()}`, name: `Group ${current.length}`, productIds: [], enabled: true }
    ]);
  }

  function moveProductToGroup(productId: string, targetGroupId: string) {
    setCheckoutGroups((current) =>
      current.map((group) => ({
        ...group,
        productIds:
          group.id === targetGroupId
            ? [...group.productIds.filter((id) => id !== productId), productId]
            : group.productIds.filter((id) => id !== productId)
      }))
    );
    setDraggedProductId(null);
  }

  function deleteCheckoutGroup(groupId: string) {
    if (checkoutGroups.length <= 1) return;
    setCheckoutGroups((current) => {
      const groupToDelete = current.find((group) => group.id === groupId);
      const targetGroup = current.find((group) => group.id !== groupId);
      if (!groupToDelete || !targetGroup) return current;
      const remainingGroups = current
        .filter((group) => group.id !== groupId)
        .map((group) =>
          group.id === targetGroup.id
            ? {
                ...group,
                productIds: [
                  ...group.productIds,
                  ...groupToDelete.productIds.filter((id) => !group.productIds.includes(id))
                ]
              }
            : group
        );
      return remainingGroups.length === 1
        ? [{ ...remainingGroups[0], name: 'Default group' }]
        : remainingGroups;
    });
  }

  function selectImage(file: File | null) {
    if (!file) return;
    setImageFile(file);
    setImageName(file.name);
  }

  async function createCollection() {
    const missingName = !name.trim();
    const missingBrand = !brandId.trim();
    if (missingName || missingBrand) {
      setShowValidation(true);
      toast.error(
        missingName ? t('pages.collections.nameRequired') : t('pages.collections.brandRequired')
      );
      return;
    }
    if (selectedProductIds.length === 0) {
      toast.error(t('pages.collections.atLeastOneProduct'));
      return;
    }
    if (
      selectedProductIds.length > 0 &&
      checkoutGroups.some((group) => group.productIds.length === 0)
    ) {
      toast.error(t('pages.collections.emptyGroupError'));
      return;
    }
    if (selectedProductIds.length > 0 && getEnabledProductIds().length === 0) {
      toast.error(t('pages.collections.atLeastOneEnabledProduct'));
      return;
    }
    setSaving(true);
    setShowValidation(false);
    setError('');
    try {
      const imageData = imageFile
        ? await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Could not read collection image'));
            reader.readAsDataURL(imageFile);
          })
        : undefined;
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          brand_id: brandId === '__primary_business__' ? undefined : brandId,
          product_ids: selectedProductIds,
          image_data: imageData,
          image_content_type: imageFile?.type,
          groups: checkoutGroups.map((group) => ({
            name: group.name,
            product_ids: group.productIds
          })),
          effective_at_on_upgrade: upgradeStart,
          effective_at_on_downgrade: downgradeStart,
          proration_billing_mode_on_upgrade: upgradeCharge,
          proration_billing_mode_on_downgrade: downgradeCharge,
          on_payment_failure: paymentFailure
        })
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        const apiMessage = payload?.error?.message ?? '';
        if (apiMessage === 'product collection groups cannot be empty') {
          throw new Error(t('pages.collections.emptyGroupError'));
        }
        const duplicateProduct = apiMessage.match(
          /^product (\S+) is already in active collection (\S+)$/
        );
        if (duplicateProduct) {
          throw new Error(
            t('pages.collections.productAlreadyInCollection', {
              productId: duplicateProduct[1],
              collectionId: duplicateProduct[2]
            })
          );
        }
        if (apiMessage === 'product is already in a collection or invalid') {
          throw new Error(t('pages.collections.productAlreadyInCollectionGeneric'));
        }
        throw new Error('Could not create collection');
      }
      router.push('/dashboard/product/collections');
    } catch (requestError) {
      toast.error(
        requestError instanceof Error && requestError.message !== 'Could not create collection'
          ? requestError.message
          : t('pages.collections.saveError')
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className='space-y-5'>
      <div className='flex items-start justify-between gap-4'>
        <div>
          <h1 className='text-xl font-semibold'>{title}</h1>
          <p className='text-muted-foreground text-sm'>{t('pages.collections.newDescription')}</p>
        </div>
        <Button onClick={createCollection} disabled={saving}>
          {saving ? (
            <Skeleton className='h-4 w-28 bg-primary-foreground/30' />
          ) : (
            t('pages.collections.create')
          )}
        </Button>
      </div>

      <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.8fr)]'>
        <div className='space-y-5'>
          <section className='rounded-xl border'>
            <div className='border-b px-5 py-4'>
              <h2 className='text-sm font-semibold'>{t('pages.collections.details')}</h2>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('pages.collections.detailsDescription')}
              </p>
            </div>
            <div className='space-y-5 p-5'>
              <label className='space-y-1.5 text-sm'>
                <span>{t('pages.collections.name')} *</span>
                <Input
                  className={showValidation && !name.trim() ? 'border-destructive' : undefined}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('pages.collections.namePlaceholder')}
                />
              </label>
              <label className='space-y-1.5 text-sm'>
                <span>{t('pages.collections.brand')} *</span>
                <select
                  className={`border-input bg-background h-10 w-full rounded-md border px-3 text-sm ${showValidation && !brandId ? 'border-destructive' : ''}`}
                  value={brandId}
                  onChange={(event) => setBrandId(event.target.value)}
                  disabled={isHydrated && brandsLoading}
                >
                  <option value=''>
                    {brandsLoading ? t('common.loading') : t('pages.collections.selectBrand')}
                  </option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className='rounded-xl border'>
            <div className='border-b px-5 py-4'>
              <h2 className='text-sm font-semibold'>{t('pages.collections.mediaDescription')}</h2>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('pages.collections.mediaDescriptionHint')}
              </p>
            </div>
            <div className='space-y-5 p-5'>
              <label className='space-y-1.5 text-sm'>
                <span>{t('pages.collections.productDescription')}</span>
                <span className='hidden'>
                  <Icons.bold className='size-4' />
                  <Icons.italic className='size-4' />
                  <span className='h-4 w-px bg-border' />
                  <span className='text-xs'>☷</span>
                  <span className='text-xs'>☰</span>
                  <span className='text-xs'>❞</span>
                </span>
                <textarea
                  className='border-input bg-background min-h-32 w-full rounded-md border px-3 py-2 text-sm'
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={t('pages.collections.descriptionPlaceholder')}
                />
              </label>
              <div className='space-y-1.5 text-sm'>
                <p>{t('pages.collections.productImage')}</p>
                <p className='text-muted-foreground text-xs'>
                  {t('pages.collections.productImageHint')}
                </p>
                <label
                  className={`border-input hover:bg-muted/50 flex min-h-28 cursor-pointer rounded-md border px-5 py-4 ${imagePreview ? 'items-center gap-4 text-left' : 'items-center justify-center text-center'}`}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    selectImage(event.dataTransfer.files?.[0] ?? null);
                  }}
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt={imageName}
                      className='size-[86px] rounded-lg object-cover'
                    />
                  ) : (
                    <span className='flex flex-col items-center gap-2'>
                      <span className='bg-muted flex size-10 items-center justify-center rounded-full'>
                        <Icons.upload className='text-muted-foreground size-5' />
                      </span>
                      <span className='text-primary text-sm'>
                        {t('pages.collections.uploadImage')}
                      </span>
                      <span className='text-muted-foreground text-xs'>
                        {t('pages.collections.imageRequirements')}
                      </span>
                    </span>
                  )}
                  {imagePreview && (
                    <span className='min-w-0 flex-1'>
                      <span className='block truncate text-sm font-medium'>
                        {imageName || t('pages.collections.uploadImage')}
                      </span>
                      <span className='text-muted-foreground mt-1 block text-sm'>
                        {imageFile && imageFile.size >= 1024 * 1024
                          ? `${(imageFile.size / (1024 * 1024)).toFixed(1)} MB`
                          : `${Math.max(1, Math.round((imageFile?.size ?? 0) / 1024))} KB`}
                      </span>
                    </span>
                  )}
                  {imageFile && (
                    <button
                      type='button'
                      aria-label={t('common.delete')}
                      className='bg-muted text-muted-foreground hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-full'
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setImageFile(null);
                        setImageName('');
                      }}
                    >
                      <Icons.trash className='size-4' />
                    </button>
                  )}
                  <input
                    type='file'
                    accept='image/png,image/jpeg,image/webp'
                    className='sr-only'
                    onChange={(event) => selectImage(event.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>
          </section>

          <section className='rounded-xl border'>
            <div className='px-5 pt-5'>
              <h2 className='text-sm font-semibold'>{t('pages.collections.products')}</h2>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('pages.collections.productsDescription')}
              </p>
            </div>
            <div className='space-y-3 p-5'>
              <Button
                type='button'
                variant='outline'
                className='h-12 w-full justify-between px-3'
                onClick={() => {
                  setDraftSelectedProductIds(selectedProductIds);
                  setProductPickerOpen(true);
                }}
              >
                <span className='flex items-center gap-3'>
                  <span className='bg-muted flex size-8 items-center justify-center rounded-md'>
                    <Icons.product className='size-4' />
                  </span>
                  {t('pages.collections.addProducts')}
                </span>
                <span className='bg-muted flex size-8 items-center justify-center rounded-md'>
                  <Icons.add className='size-4' />
                </span>
              </Button>
              {checkoutGroups.length > 0 && (
                <div className='space-y-3'>
                  {checkoutGroups
                    .filter((group) => group.id !== 'default' || group.productIds.length > 0)
                    .map((group) => (
                      <div
                        key={group.id}
                        className='rounded-lg border px-5'
                        onDragOver={(event) => {
                          if (checkoutGroups.length > 1) event.preventDefault();
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (draggedProductId) moveProductToGroup(draggedProductId, group.id);
                        }}
                      >
                        <div className='flex items-center justify-between py-4'>
                          {checkoutGroups.length > 1 ? (
                            <Input
                              value={group.name}
                              onChange={(event) =>
                                setCheckoutGroups((current) =>
                                  current.map((item) =>
                                    item.id === group.id
                                      ? { ...item, name: event.target.value }
                                      : item
                                  )
                                )
                              }
                              placeholder={t('localizedMisc.untitledGroup')}
                              className='h-8 max-w-40 px-2 text-sm'
                            />
                          ) : (
                            <span className='text-sm text-muted-foreground'>{group.name}</span>
                          )}
                          <span className='flex items-center gap-3'>
                            {checkoutGroups.length > 1 && (
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button type='button' variant='ghost' size='icon-sm'>
                                      <Icons.ellipsis className='size-4' />
                                    </Button>
                                  }
                                />
                                <DropdownMenuContent align='end' className='w-36'>
                                  <DropdownMenuItem onClick={() => deleteCheckoutGroup(group.id)}>
                                    {t('pages.collections.deleteGroup')}
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                            <Switch
                              className={
                                group.enabled && activeGroupCount <= 1
                                  ? 'cursor-not-allowed'
                                  : undefined
                              }
                              checked={group.enabled}
                              onCheckedChange={(enabled) => setGroupEnabled(group.id, enabled)}
                            />
                          </span>
                        </div>
                        <div className='divide-y'>
                          {group.productIds.map((productId) => {
                            const product = products.find((item) => item.id === productId);
                            if (!product) return null;
                            const disabled = disabledProductIds.includes(product.id);
                            return (
                              <div
                                key={product.id}
                                draggable={checkoutGroups.length > 1}
                                onDragStart={(event) => {
                                  setDraggedProductId(product.id);
                                  event.dataTransfer.effectAllowed = 'move';
                                  const preview = document.createElement('div');
                                  preview.textContent = product.name;
                                  preview.style.position = 'fixed';
                                  preview.style.top = '-1000px';
                                  preview.style.left = '-1000px';
                                  preview.style.width = '240px';
                                  preview.style.border = '1px solid #d1d5db';
                                  preview.style.borderRadius = '8px';
                                  preview.style.background = 'white';
                                  preview.style.padding = '10px 12px';
                                  preview.style.fontSize = '14px';
                                  preview.style.color = '#111827';
                                  document.body.appendChild(preview);
                                  event.dataTransfer.setDragImage(preview, 20, 20);
                                  window.setTimeout(() => preview.remove(), 0);
                                }}
                                onDragEnd={() => setDraggedProductId(null)}
                                className='flex cursor-grab items-center gap-3 py-4 active:cursor-grabbing'
                              >
                                <Icons.gripVertical className='text-muted-foreground size-3 shrink-0' />
                                <span
                                  className={`min-w-0 flex-1 truncate text-sm ${disabled ? 'text-muted-foreground line-through' : ''}`}
                                >
                                  {product.name}
                                </span>
                                <span className='text-muted-foreground text-sm'>
                                  {product.currency} {Number(product.price).toFixed(2)}
                                </span>
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    render={
                                      <Button type='button' variant='ghost' size='icon-sm'>
                                        <Icons.ellipsis className='size-4' />
                                      </Button>
                                    }
                                  />
                                  <DropdownMenuContent align='end' className='w-36'>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        window.open(
                                          `/dashboard/product/edit?id=${encodeURIComponent(product.id)}`,
                                          '_blank',
                                          'noopener,noreferrer'
                                        )
                                      }
                                    >
                                      {t('pages.collections.editProduct')}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        window.open(
                                          `/dashboard/product/duplicate?id=${encodeURIComponent(product.id)}`,
                                          '_blank',
                                          'noopener,noreferrer'
                                        )
                                      }
                                    >
                                      {t('pages.collections.duplicateProduct')}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => removeProduct(product.id)}>
                                      {t('pages.collections.removeProduct')}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                                <Switch
                                  size='sm'
                                  className={
                                    !disabled && getEnabledProductIds().length <= 1
                                      ? 'cursor-not-allowed'
                                      : undefined
                                  }
                                  checked={!disabled}
                                  onCheckedChange={(enabled) =>
                                    setProductEnabled(product.id, enabled)
                                  }
                                />
                              </div>
                            );
                          })}
                          {group.productIds.length === 0 && (
                            <p className='text-muted-foreground py-5 text-center text-sm'>
                              {t('pages.collections.emptyGroup')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
              {selectedProducts.length > 0 && (
                <div className='flex flex-wrap gap-3 pt-1'>
                  <Button
                    type='button'
                    variant='secondary'
                    onClick={() => {
                      setDraftSelectedProductIds(selectedProductIds);
                      setProductPickerOpen(true);
                    }}
                  >
                    <Icons.add className='size-4' />
                    {t('pages.collections.addProducts')}
                  </Button>
                  <Button type='button' variant='secondary' onClick={createCheckoutGroup}>
                    <Icons.add className='size-4' />
                    {t('pages.collections.createCheckoutGroup')}
                  </Button>
                </div>
              )}
            </div>
          </section>
          <section className='rounded-xl border'>
            <div className='border-b px-5 py-4'>
              <h2 className='text-sm font-semibold'>{t('pages.collections.upgradeDowngrade')}</h2>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('pages.collections.upgradeDowngradeHint')}
              </p>
            </div>
            <div className='space-y-5 p-5 text-sm'>
              <p className='font-medium'>{t('pages.collections.onUpgrade')}</p>
              <div className='grid gap-4 md:grid-cols-2'>
                <label className='space-y-1.5'>
                  <span>{t('pages.collections.whenPlanStarts')}</span>
                  <BehaviorDropdown
                    value={upgradeStart}
                    options={planStartOptions}
                    onValueChange={setUpgradeStart}
                  />
                </label>
                <label className='space-y-1.5'>
                  <span>{t('pages.collections.howCharged')}</span>
                  <BehaviorDropdown
                    value={upgradeCharge}
                    options={chargeOptions}
                    onValueChange={setUpgradeCharge}
                  />
                </label>
              </div>
              <div className='border-t pt-5'>
                <p className='mb-4 font-medium'>{t('pages.collections.onDowngrade')}</p>
                <div className='grid gap-4 md:grid-cols-2'>
                  <label className='space-y-1.5'>
                    <span>{t('pages.collections.whenPlanStarts')}</span>
                    <BehaviorDropdown
                      value={downgradeStart}
                      options={downgradePlanStartOptions}
                      onValueChange={setDowngradeStart}
                    />
                  </label>
                  <label className='space-y-1.5'>
                    <span>{t('pages.collections.howCharged')}</span>
                    <BehaviorDropdown
                      value={downgradeCharge}
                      options={chargeOptions}
                      onValueChange={setDowngradeCharge}
                    />
                  </label>
                </div>
              </div>
              <div className='border-t pt-5'>
                <label className='space-y-1.5'>
                  <span>{t('pages.collections.paymentFails')}</span>
                  <BehaviorDropdown
                    value={paymentFailure}
                    options={paymentFailureOptions}
                    onValueChange={setPaymentFailure}
                  />
                </label>
              </div>
            </div>
          </section>
          {error && <p className='text-destructive text-sm'>{error}</p>}
        </div>

        <aside className='sticky top-20 rounded-xl border'>
          <div className='border-b px-5 py-4'>
            <h2 className='text-sm font-semibold'>{t('pages.collections.preview')}</h2>
            <p className='text-muted-foreground mt-1 text-sm'>
              {t('pages.collections.previewDescription')}
            </p>
          </div>
          <div className='m-4 rounded-lg border bg-background'>
            <div className='flex items-center justify-between border-b px-4 py-4 text-xs'>
              <span className='font-medium'>
                {brands.find((brand) => brand.id === brandId)?.name ?? t('pages.collections.brand')}
              </span>
              <span className='rounded border px-2 py-1'>{t('localizedMisc.payInUsd')}⌄</span>
            </div>
            <div className='space-y-3 p-4'>
              <p className='text-xs font-medium'>{name || t('pages.collections.name')}</p>
              {previewGroups.length > 0 && (
                <div className='flex flex-wrap gap-2'>
                  {previewGroups.map((group) => (
                    <button
                      key={group.id}
                      type='button'
                      className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs ${group.id === previewGroup?.id ? 'border-input bg-muted font-medium' : 'text-muted-foreground'}`}
                      onClick={() => {
                        setPreviewGroupId(group.id);
                        setPreviewProductId('');
                      }}
                    >
                      {group.name}
                    </button>
                  ))}
                </div>
              )}
              {!previewProduct ? (
                <div className='rounded border border-dashed px-3 py-6 text-center text-xs text-muted-foreground'>
                  {t('pages.collections.previewEmpty')}
                </div>
              ) : (
                <div className='space-y-3'>
                  {previewProducts?.map((product) => (
                    <button
                      key={product.id}
                      type='button'
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-4 text-left text-xs ${product.id === previewProduct.id ? 'border-lime-500' : ''}`}
                      onClick={() => setPreviewProductId(product.id)}
                    >
                      <span className='flex items-center gap-2'>
                        <span
                          className={`size-3 rounded-full border ${product.id === previewProduct.id ? 'border-lime-500 bg-lime-500' : 'border-muted-foreground'}`}
                        />
                        {product.name}
                      </span>
                      <span>
                        {product.currency} {Number(product.price).toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className='space-y-3 border-t px-4 py-4 text-xs'>
              <div className='flex justify-between'>
                <span>{t('localizedMisc.subtotal')}</span>
                <span>
                  {previewProduct?.currency ?? '$'} {previewSubtotal.toFixed(2)}
                </span>
              </div>
              <div className='flex justify-between'>
                <span>{t('localizedMisc.tax')}</span>
                <span>
                  {previewProduct?.currency ?? '$'} {previewTax.toFixed(2)} (10%)
                </span>
              </div>
              <div className='flex justify-between font-medium'>
                <span>{t('localizedMisc.total')}</span>
                <span>
                  {previewProduct?.currency ?? '$'} {(previewSubtotal + previewTax).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
      <div className='flex justify-end'>
        <Button onClick={createCollection} disabled={saving}>
          {saving ? (
            <Skeleton className='h-4 w-28 bg-primary-foreground/30' />
          ) : (
            t('pages.collections.create')
          )}
        </Button>
      </div>
      <Sheet
        open={productPickerOpen}
        onOpenChange={(open) => {
          if (!open) setDraftSelectedProductIds(selectedProductIds);
          setProductPickerOpen(open);
        }}
      >
        <SheetContent side='right' className='w-full gap-0 overflow-hidden p-0 sm:!max-w-md'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.collections.selectProducts')}</SheetTitle>
            <SheetDescription>{t('pages.collections.selectProductsDescription')}</SheetDescription>
          </SheetHeader>
          <div className='min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5'>
            <select
              className='border-input bg-background h-10 w-full rounded-md border px-3 text-sm'
              value=''
              onChange={(event) => {
                const productId = event.target.value;
                if (productId) setDraftSelectedProductIds((current) => [...current, productId]);
              }}
              disabled={loading || availableProducts.length === 0}
            >
              <option value=''>
                {loading ? t('common.loading') : t('pages.collections.selectProduct')}
              </option>
              {availableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
            {!loading && availableProducts.length === 0 && (
              <p className='text-muted-foreground py-3 text-center text-sm'>
                {t('pages.collections.noProducts')}
              </p>
            )}
            <div className='space-y-3'>
              {draftSelectedProducts.map((product) => (
                <div
                  key={product.id}
                  className='flex items-center justify-between rounded-lg border px-3 py-3 text-sm'
                >
                  <span className='min-w-0 truncate'>{product.name}</span>
                  <span className='flex shrink-0 items-center gap-2'>
                    <span className='text-muted-foreground'>
                      {product.currency} {Number(product.price).toFixed(2)}
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      onClick={() =>
                        setDraftSelectedProductIds((current) =>
                          current.filter((id) => id !== product.id)
                        )
                      }
                    >
                      <Icons.close className='size-4' />
                    </Button>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <SheetFooter className='border-t px-6 py-4'>
            <Button
              type='button'
              className='w-full'
              disabled={draftSelectedProducts.length === 0}
              onClick={() => {
                commitSelectedProducts(draftSelectedProductIds);
                setProductPickerOpen(false);
              }}
            >
              {t('pages.collections.addSelectedProducts')} ({draftSelectedProducts.length})
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
