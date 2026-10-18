'use client';

import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Icons } from '@/components/icons';
import { Heading } from '@/components/ui/heading';
import { useI18n } from '@/i18n/provider';
import { useRouter } from 'next/navigation';
import type { Product, ProductsResponse } from '@/features/products/api/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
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
type CollectionColumnId = 'name' | 'id' | 'products' | 'createdAt' | 'paymentLink' | 'actions';
type CollectionColumn = { id: CollectionColumnId; label: string; width: string };

type CollectionsPageProps = {
  view?: 'active' | 'archived';
};

function CollectionsPageSkeleton({ view }: CollectionsPageProps) {
  const columns = view === 'archived' ? [220, 320, 220, 180, 160] : [220, 320, 220, 180, 220];

  return (
    <div className='flex flex-1 flex-col gap-5'>
      <Skeleton className='h-9 w-40' />
      {view === 'archived' && <Skeleton className='h-9 w-44' />}

      <div className='flex items-center justify-between gap-4'>
        <Skeleton className='h-9 w-28' />
        {view === 'active' && <Skeleton className='h-9 w-36' />}
      </div>

      {view === 'active' && (
        <div className='grid gap-4 md:grid-cols-3'>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className='h-[122px] rounded-xl border p-6'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='mt-3 h-9 w-8' />
            </div>
          ))}
        </div>
      )}

      <div className='overflow-hidden rounded-lg border'>
        <Table className='w-full table-fixed'>
          <TableHeader className='bg-muted'>
            <TableRow>
              {columns.map((width, index) => (
                <TableHead key={index} style={{ width }}>
                  <Skeleton className='h-4 w-3/5' />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 4 }, (_, rowIndex) => (
              <TableRow key={rowIndex}>
                {columns.map((width, cellIndex) => (
                  <TableCell key={cellIndex} style={{ width }}>
                    <Skeleton
                      className={
                        cellIndex === columns.length - 1 ? 'ml-auto h-7 w-24' : 'h-4 w-3/4'
                      }
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className='flex items-center justify-between gap-4'>
        <Skeleton className='h-4 w-24' />
        <div className='flex items-center gap-3'>
          <Skeleton className='h-8 w-28' />
          <Skeleton className='h-8 w-20' />
          <div className='flex gap-1'>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className='size-8' />
            ))}
          </div>
        </div>
      </div>

      {view === 'active' && (
        <div className='flex justify-end'>
          <Skeleton className='h-9 w-52' />
        </div>
      )}
    </div>
  );
}

export default function CollectionsPage({ view = 'active' }: CollectionsPageProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [archivedCount, setArchivedCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [open, setOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Collection | null>(null);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState('');
  const [visibleColumns, setVisibleColumns] = useState<Record<CollectionColumnId, boolean>>({
    name: true,
    id: true,
    products: true,
    createdAt: true,
    paymentLink: true,
    actions: true
  });

  async function loadCollections() {
    const params = new URLSearchParams({ view, limit: '20' });
    const cursor = cursors[pageIndex];
    if (cursor) params.set('before', cursor);
    const response = await fetch(`/api/collections?${params}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load collections');
    const data = (await response.json()) as {
      items: Collection[];
      active_total?: number;
      archived_total?: number;
      next_cursor?: string | null;
    };
    setCollections(data.items ?? []);
    if (typeof data.active_total === 'number' && data.active_total >= 0) {
      setActiveCount(data.active_total);
    }
    if (typeof data.archived_total === 'number' && data.archived_total >= 0) {
      setArchivedCount(data.archived_total);
    }
    setNextCursor(data.next_cursor ?? null);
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
  }, [t, view, pageIndex]);

  const selectedProducts = useMemo(
    () =>
      selectedProductIds
        .map((id) => products.find((product) => product.id === id))
        .filter(Boolean) as Product[],
    [products, selectedProductIds]
  );
  const availableProducts = products.filter((product) => !selectedProductIds.includes(product.id));
  const collectionColumns: CollectionColumn[] =
    view === 'archived'
      ? [
          { id: 'name', label: t('pages.collections.name'), width: '1.1fr' },
          { id: 'id', label: t('pages.collections.id'), width: '1.5fr' },
          { id: 'products', label: t('pages.collections.productCount'), width: '1.2fr' },
          { id: 'createdAt', label: t('pages.collections.createdAt'), width: '1fr' },
          { id: 'actions', label: '', width: '1fr' }
        ]
      : [
          { id: 'name', label: t('pages.collections.name'), width: '1.1fr' },
          { id: 'id', label: t('pages.collections.id'), width: '1.5fr' },
          { id: 'products', label: t('pages.collections.productCount'), width: '1.2fr' },
          { id: 'createdAt', label: t('pages.collections.createdAt'), width: '1fr' },
          { id: 'paymentLink', label: t('pages.collections.paymentLink'), width: '1fr' }
        ];
  const visibleCollectionColumns = collectionColumns.filter((column) => visibleColumns[column.id]);
  const collectionGridStyle = {
    gridTemplateColumns: visibleCollectionColumns.map((column) => column.width).join(' ')
  };

  function collectionCell(collection: Collection, columnId: CollectionColumnId) {
    if (columnId === 'name') return <span className='font-medium'>{collection.name}</span>;
    if (columnId === 'id') return <span className='text-muted-foreground'>{collection.id}</span>;
    if (columnId === 'products') return <span>{collection.product_count}</span>;
    if (columnId === 'createdAt')
      return <span>{new Date(collection.created_at).toLocaleDateString()}</span>;
    if (columnId === 'actions' && view === 'archived') {
      return (
        <Button
          type='button'
          variant='secondary'
          size='sm'
          onClick={() => void restoreCollection(collection)}
        >
          {t('pages.collections.restoreAction')}
        </Button>
      );
    }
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
            <DropdownMenuItem
              variant='destructive'
              disabled={collection.status === 'archived'}
              onClick={() => void archiveCollection(collection)}
            >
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
    setShowValidation(false);
    setProductPickerOpen(false);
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
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        const apiMessage = payload?.error?.message ?? '';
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
      await loadCollections();
      setOpen(false);
      resetForm();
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

  async function archiveCollection(collection: Collection) {
    setArchiveTarget(collection);
  }

  async function restoreCollection(collection: Collection) {
    try {
      const response = await fetch(`/api/collections/${encodeURIComponent(collection.id)}`, {
        method: 'PATCH'
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        const apiMessage = payload?.error?.message ?? '';
        const conflict = apiMessage.match(
          /^product (\S+) from collection (\S+) is already in active collection (\S+)$/
        );
        if (conflict) {
          throw new Error(
            t('pages.collections.restoreProductConflict', {
              productId: conflict[1],
              archivedCollectionId: conflict[2],
              activeCollectionId: conflict[3]
            })
          );
        }
        throw new Error('Could not restore collection');
      }
      toast.success(t('pages.collections.restoreSuccess'));
      await loadCollections();
    } catch (restoreError) {
      toast.error(
        restoreError instanceof Error && restoreError.message !== 'Could not restore collection'
          ? restoreError.message
          : t('pages.collections.restoreError')
      );
    }
  }

  async function confirmArchiveCollection() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const response = await fetch(`/api/collections/${encodeURIComponent(archiveTarget.id)}`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Could not archive collection');
      toast.success(t('pages.collections.archiveSuccess'));
      await loadCollections();
      setArchiveTarget(null);
    } catch {
      toast.error(t('pages.collections.archiveError'));
    } finally {
      setArchiving(false);
    }
  }

  if (loading) return <CollectionsPageSkeleton view={view} />;

  return (
    <div className='space-y-4'>
      <Heading
        title={view === 'archived' ? t('pages.collections.archived') : t('pages.collections.title')}
        description=''
      />
      {view === 'archived' && (
        <Link
          href='/dashboard/product/collections'
          className={cn(buttonVariants({ variant: 'ghost' }), '-ml-2 gap-2')}
        >
          <Icons.chevronLeft className='h-4 w-4' />
          {t('pages.collections.backToCollections')}
        </Link>
      )}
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
        {view === 'active' && (
          <Button onClick={() => router.push('/dashboard/product/create/product-collection')}>
            <Icons.add className='size-4' />
            {t('pages.collections.create')}
          </Button>
        )}
      </div>
      {view === 'active' && (
        <div className='grid gap-4 md:grid-cols-3'>
          {[
            [t('pages.collections.all'), activeCount + archivedCount],
            [t('pages.collections.active'), activeCount],
            [t('pages.collections.archived'), archivedCount]
          ].map(([label, count]) => (
            <div key={String(label)} className='rounded-xl border px-5 py-5'>
              <p className='text-muted-foreground text-sm'>{label}</p>
              <p className='mt-2 text-2xl font-semibold'>{count}</p>
            </div>
          ))}
        </div>
      )}
      <div className='overflow-hidden rounded-lg border'>
        <div
          style={collectionGridStyle}
          className='grid gap-4 bg-muted/50 px-4 py-3 text-sm font-medium [&>span:not(:last-child)]:border-r [&>span:not(:last-child)]:border-border [&>span:not(:last-child)]:pr-4'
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
              from: collections.length ? pageIndex * 20 + 1 : 0,
              to: pageIndex * 20 + collections.length
            })}
          </span>
          <Button
            type='button'
            variant='outline'
            size='icon-sm'
            disabled={pageIndex === 0}
            onClick={() => setPageIndex((index) => index - 1)}
          >
            <Icons.chevronLeft className='size-4' />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon-sm'
            disabled={!nextCursor}
            onClick={() => {
              if (!nextCursor) return;
              setCursors((current) => [...current.slice(0, pageIndex + 1), nextCursor]);
              setPageIndex((index) => index + 1);
            }}
          >
            <Icons.chevronRight className='size-4' />
          </Button>
        </div>
      </div>
      {view === 'active' && (
        <div className='flex justify-end'>
          <Button
            type='button'
            variant='secondary'
            onClick={() => router.push('/dashboard/product/collections/archive')}
          >
            {t('pages.collections.viewArchived')}
          </Button>
        </div>
      )}
      {error && !open && <p className='text-destructive text-sm'>{error}</p>}

      <Dialog
        open={archiveTarget !== null}
        onOpenChange={(value) => {
          if (!value && !archiving) setArchiveTarget(null);
        }}
      >
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader className='pr-8'>
            <div className='bg-muted flex size-12 items-center justify-center rounded-full'>
              <Icons.info className='size-6' />
            </div>
            <DialogTitle>
              {t('pages.collections.archiveConfirmTitle', { name: archiveTarget?.name ?? '' })}
            </DialogTitle>
            <DialogDescription>
              {t('pages.collections.archiveConfirmDescription')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className='grid grid-cols-2 sm:flex-row sm:justify-stretch'>
            <Button
              type='button'
              variant='secondary'
              className='w-full'
              onClick={() => setArchiveTarget(null)}
              disabled={archiving}
            >
              {t('common.close')}
            </Button>
            <Button
              type='button'
              className='w-full'
              onClick={() => void confirmArchiveCollection()}
              disabled={archiving}
            >
              {t('pages.collections.archiveAction')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
              <Input
                className={showValidation && !name.trim() ? 'border-destructive' : undefined}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className='space-y-1.5 text-sm'>
              <span>{t('pages.collections.description')}</span>
              <textarea
                aria-label={t('pages.collections.description')}
                className='border-input bg-background min-h-24 w-full rounded-md border px-3 py-2 text-sm'
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className='space-y-1.5 text-sm'>
              <span>{t('pages.collections.brand')} *</span>
              <select
                className={`border-input bg-background h-10 w-full rounded-md border px-3 text-sm ${showValidation && !brandId.trim() ? 'border-destructive' : ''}`}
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
