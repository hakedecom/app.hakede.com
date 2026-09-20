'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { useRouter } from 'next/navigation';
import type { Product, ProductsResponse } from '@/features/products/api/types';
import { useEffect, useMemo, useState } from 'react';

type Collection = {
  id: string;
  name: string;
  description?: string;
  brand_name?: string;
  product_count: number;
  created_at: string;
  status?: 'active' | 'archived';
};

type Brand = { id: string; name: string; primary?: boolean };

export default function CollectionsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [open, setOpen] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    id: true,
    products: true,
    createdAt: true,
    paymentLink: true
  });

  async function loadCollections() {
    const response = await fetch('/api/collections', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load collections');
    const data = (await response.json()) as { items: Collection[] };
    setCollections(data.items ?? []);
  }

  useEffect(() => {
    void Promise.all([
      loadCollections(),
      fetch('/api/products?limit=100').then(
        (response) => response.json() as Promise<ProductsResponse>
      ),
      fetch('/api/business/brands').then(
        (response) => response.json() as Promise<{ items: Brand[] }>
      )
    ])
      .then(([, productData, brandData]) => {
        setProducts(productData.items ?? []);
        setBrands(brandData.items ?? []);
        setBrandId(
          brandData.items?.find((brand) => brand.primary)?.id ?? brandData.items?.[0]?.id ?? ''
        );
      })
      .catch(() => setError(t('pages.collections.loadError')))
      .finally(() => setLoading(false));
  }, [t]);

  const selectedProducts = useMemo(
    () =>
      selectedProductIds
        .map((id) => products.find((product) => product.id === id))
        .filter(Boolean) as Product[],
    [products, selectedProductIds]
  );
  const availableProducts = products.filter((product) => !selectedProductIds.includes(product.id));
  const activeCollections = collections.filter((collection) => collection.status !== 'archived');
  const archivedCollections = collections.filter((collection) => collection.status === 'archived');
  const collectionColumns = [
    { id: 'name', label: t('pages.collections.name'), width: '1.1fr' },
    { id: 'id', label: t('pages.collections.id'), width: '1.5fr' },
    { id: 'products', label: t('pages.collections.productCount'), width: '1.2fr' },
    { id: 'createdAt', label: t('pages.collections.createdAt'), width: '1fr' },
    { id: 'paymentLink', label: t('pages.collections.paymentLink'), width: '1fr' }
  ] as const;
  const visibleCollectionColumns = collectionColumns.filter((column) => visibleColumns[column.id]);
  const collectionGridStyle = {
    gridTemplateColumns: visibleCollectionColumns.map((column) => column.width).join(' ')
  };

  function collectionCell(collection: Collection, columnId: keyof typeof visibleColumns) {
    if (columnId === 'name') return <span className='font-medium'>{collection.name}</span>;
    if (columnId === 'id') return <span className='text-muted-foreground'>{collection.id}</span>;
    if (columnId === 'products') return <span>{collection.product_count}</span>;
    if (columnId === 'createdAt')
      return <span>{new Date(collection.created_at).toLocaleDateString()}</span>;
    return (
      <div className='flex items-center gap-2'>
        <Button type='button' variant='secondary' size='sm'>
          {t('pages.collections.share')}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label={t('common.actions')}
              />
            }
          >
            <Icons.ellipsis className='size-4' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-40'>
            <DropdownMenuItem>{t('pages.collections.edit')}</DropdownMenuItem>
            <DropdownMenuItem>{t('pages.collections.copy')}</DropdownMenuItem>
            <DropdownMenuItem variant='destructive'>
              {t('pages.collections.archiveAction')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  function collectionTableSkeleton() {
    return Array.from({ length: 5 }, (_, rowIndex) => (
      <div
        key={rowIndex}
        className='grid grid-cols-[1.1fr_1.5fr_1.2fr_1fr_1fr] gap-4 border-t px-4 py-4'
      >
        <Skeleton className='h-4 w-3/4' />
        <Skeleton className='h-4 w-28' />
        <Skeleton className='h-4 w-16' />
        <Skeleton className='h-4 w-28' />
        <Skeleton className='h-7 w-20' />
      </div>
    ));
  }

  function resetForm() {
    setName('');
    setDescription('');
    setSelectedProductIds([]);
    setError('');
    setProductPickerOpen(false);
  }

  async function createCollection() {
    if (!name.trim() || !brandId) {
      setError(t('pages.collections.required'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          brand_id: brandId,
          product_ids: selectedProductIds
        })
      });
      if (!response.ok) throw new Error('Could not create collection');
      await loadCollections();
      setOpen(false);
      resetForm();
    } catch {
      setError(t('pages.collections.saveError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-4'>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant='secondary' size='sm' />}>
            <Icons.settings className='size-4' />
            {t('pages.collections.editColumns')}
          </DropdownMenuTrigger>
          <DropdownMenuContent align='start' className='w-56'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('pages.collections.toggleColumns')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {collectionColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={visibleColumns[column.id]}
                  onCheckedChange={(checked) =>
                    setVisibleColumns((current) => ({ ...current, [column.id]: checked === true }))
                  }
                  onSelect={(event) => event.preventDefault()}
                >
                  {column.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button onClick={() => router.push('/dashboard/product/create/product-collection')}>
          <Icons.add className='size-4' />
          {t('pages.collections.create')}
        </Button>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        {loading
          ? Array.from({ length: 3 }, (_, index) => (
              <div key={index} className='rounded-xl border px-5 py-5'>
                <Skeleton className='h-4 w-32' />
                <Skeleton className='mt-3 h-8 w-8' />
              </div>
            ))
          : [
              [t('pages.collections.all'), collections.length],
              [t('pages.collections.active'), activeCollections.length],
              [t('pages.collections.archived'), archivedCollections.length]
            ].map(([label, count]) => (
              <div key={String(label)} className='rounded-xl border px-5 py-5'>
                <p className='text-muted-foreground text-sm'>{label}</p>
                <p className='mt-2 text-2xl font-semibold'>{count}</p>
              </div>
            ))}
      </div>
      <div className='overflow-hidden rounded-lg border'>
        <div
          style={collectionGridStyle}
          className='grid gap-4 bg-muted/50 px-4 py-3 text-sm font-medium'
        >
          {visibleCollectionColumns.map((column) => (
            <span key={column.id}>{column.label}</span>
          ))}
        </div>
        {loading ? (
          collectionTableSkeleton()
        ) : collections.length === 0 ? (
          <div className='text-muted-foreground px-4 py-10 text-center text-sm'>
            {t('pages.collections.empty')}
          </div>
        ) : (
          collections.map((collection) => (
            <div
              key={collection.id}
              style={collectionGridStyle}
              className='grid items-center gap-4 border-t px-4 py-3 text-sm'
            >
              {visibleCollectionColumns.map((column) => (
                <div key={column.id}>{collectionCell(collection, column.id)}</div>
              ))}
            </div>
          ))
        )}
      </div>
      <div className='flex items-center justify-between gap-4 text-sm'>
        <div className='flex items-center gap-2'>
          <span className='text-muted-foreground'>{t('pages.collections.rowsPerPage')}</span>
          <select
            className='border-input bg-background h-8 rounded-md border px-2 text-sm'
            defaultValue='10'
          >
            <option value='10'>10</option>
          </select>
        </div>
        <div className='text-muted-foreground flex items-center gap-2'>
          <span>
            {t('pages.collections.viewing', {
              from: collections.length ? 1 : 0,
              to: collections.length
            })}
          </span>
          <Button type='button' variant='outline' size='icon-sm' disabled>
            <Icons.chevronLeft className='size-4' />
          </Button>
          <Button type='button' variant='outline' size='icon-sm' disabled>
            <Icons.chevronRight className='size-4' />
          </Button>
        </div>
      </div>
      <div className='flex justify-end'>
        <Button type='button' variant='secondary'>
          {t('pages.collections.viewArchived')}
        </Button>
      </div>
      {error && !open && <p className='text-destructive text-sm'>{error}</p>}

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) resetForm();
        }}
      >
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{t('pages.collections.newTitle')}</DialogTitle>
            <DialogDescription>{t('pages.collections.newDescription')}</DialogDescription>
          </DialogHeader>
          <div className='space-y-5'>
            <label className='space-y-1.5 text-sm'>
              <span>{t('pages.collections.name')} *</span>
              <Input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className='space-y-1.5 text-sm'>
              <span>{t('pages.collections.description')}</span>
              <textarea
                className='border-input bg-background min-h-24 w-full rounded-md border px-3 py-2 text-sm'
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className='space-y-1.5 text-sm'>
              <span>{t('pages.collections.brand')} *</span>
              <select
                className='border-input bg-background h-10 w-full rounded-md border px-3 text-sm'
                value={brandId}
                onChange={(event) => setBrandId(event.target.value)}
              >
                <option value=''>{t('pages.collections.selectBrand')}</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </label>
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium'>{t('pages.collections.products')}</p>
                  <p className='text-muted-foreground text-xs'>
                    {t('pages.collections.productsDescription')}
                  </p>
                </div>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setProductPickerOpen((value) => !value)}
                >
                  {t('pages.collections.addProducts')}
                </Button>
              </div>
              {productPickerOpen && (
                <div className='rounded-lg border p-2'>
                  {availableProducts.length === 0 ? (
                    <p className='text-muted-foreground p-3 text-sm'>
                      {t('pages.collections.noProducts')}
                    </p>
                  ) : (
                    availableProducts.map((product) => (
                      <button
                        type='button'
                        key={product.id}
                        className='hover:bg-muted flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm'
                        onClick={() => {
                          setSelectedProductIds((current) => [...current, product.id]);
                          setProductPickerOpen(false);
                        }}
                      >
                        <span>{product.name}</span>
                        <span className='text-muted-foreground'>
                          {product.currency} {Number(product.price).toFixed(2)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
              <div className='space-y-2'>
                {selectedProducts.map((product) => (
                  <div
                    key={product.id}
                    className='flex items-center justify-between rounded-lg border px-3 py-3 text-sm'
                  >
                    <span>{product.name}</span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() =>
                        setSelectedProductIds((current) =>
                          current.filter((id) => id !== product.id)
                        )
                      }
                    >
                      {t('common.delete')}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            {error && <p className='text-destructive text-sm'>{error}</p>}
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={createCollection} disabled={saving}>
              {saving ? (
                <Skeleton className='h-4 w-28 bg-primary-foreground/30' />
              ) : (
                t('pages.collections.create')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
