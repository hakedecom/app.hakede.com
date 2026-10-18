'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, useQueryStates } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { useDataTable } from '@/hooks/use-data-table';
import { useI18n } from '@/i18n/provider';
import { licenseInstancesQueryOptions, licenseKeys, licenseQueryOptions } from '../api/queries';
import { deactivateLicenseInstance, renameLicenseInstance, updateLicenseKey } from '../api/service';
import type { LicenseKeyInstance } from '../api/types';
import { licenseErrorMessage } from './license-error';

function getInstanceColumns(
  onRename: (instance: LicenseKeyInstance) => void,
  onDeactivate: (instance: LicenseKeyInstance) => void,
  t: (key: string) => string,
  locale: string
): ColumnDef<LicenseKeyInstance>[] {
  return [
    { accessorKey: 'name', header: t('pages.licenseKeysPage.instanceName') },
    {
      accessorKey: 'id',
      header: t('pages.licenseKeysPage.instanceId'),
      cell: ({ row }) => <span className='font-mono text-xs'>{row.original.id}</span>
    },
    {
      accessorKey: 'created_at',
      header: t('pages.licenseKeysPage.activatedTime'),
      cell: ({ row }) => new Date(row.original.created_at).toLocaleString(locale)
    },
    {
      accessorKey: 'status',
      header: t('pages.licenseKeysPage.status'),
      cell: ({ row }) => t(`pages.licenseKeysPage.${row.original.status}`)
    },
    {
      id: 'actions',
      header: t('pages.licenseKeysPage.actions'),
      enableHiding: false,
      cell: ({ row }) => (
        <div className='flex gap-2'>
          <Button size='sm' variant='ghost' onClick={() => onRename(row.original)}>
            {t('pages.licenseKeysPage.rename')}
          </Button>
          {row.original.status === 'active' && (
            <Button size='sm' variant='ghost' onClick={() => onDeactivate(row.original)}>
              {t('pages.licenseKeysPage.deactivate')}
            </Button>
          )}
        </div>
      )
    }
  ];
}

function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='min-w-0 space-y-1'>
      <dt className='text-muted-foreground text-sm'>{label}</dt>
      <dd className='break-all text-sm'>{children}</dd>
    </div>
  );
}

export function LicenseDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [renaming, setRenaming] = useState<LicenseKeyInstance | null>(null);
  const [instanceToDeactivate, setInstanceToDeactivate] = useState<LicenseKeyInstance | null>(null);
  const [instanceName, setInstanceName] = useState('');
  const [params] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      perPage: parseAsInteger.withDefault(10)
    },
    { shallow: true }
  );
  const page = params.page;
  const limit = params.perPage;
  const [pageCursors, setPageCursors] = useState<Record<string, string>>({});
  const [instanceTotal, setInstanceTotal] = useState(0);
  const { data: license } = useSuspenseQuery(licenseQueryOptions(id));
  const { data: instances } = useSuspenseQuery(
    licenseInstancesQueryOptions(
      id,
      page,
      limit,
      page > 1 ? pageCursors[`${limit}:${page}`] : undefined
    )
  );
  useEffect(() => {
    if (!instances.next_cursor) return;
    const key = `${limit}:${page + 1}`;
    setPageCursors((current) =>
      current[key] === instances.next_cursor
        ? current
        : { ...current, [key]: instances.next_cursor! }
    );
  }, [instances.next_cursor, limit, page]);
  useEffect(() => {
    if (instances.total >= 0) setInstanceTotal(instances.total);
  }, [instances.total]);
  const mutation = useMutation({
    mutationFn: (disabled: boolean) => updateLicenseKey(id, { disabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: licenseKeys.all });
      toast.success(
        t(
          license.status === 'active'
            ? 'pages.licenseKeysPage.keyDisabled'
            : 'pages.licenseKeysPage.keyEnabled'
        )
      );
      setConfirmOpen(false);
    },
    onError: (error) => toast.error(licenseErrorMessage(error, t))
  });
  const renameMutation = useMutation({
    mutationFn: () => renameLicenseInstance(renaming!.id, instanceName.trim()),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: licenseKeys.all });
      setRenaming(null);
      toast.success(t('pages.licenseKeysPage.instanceRenamed'));
    },
    onError: (error) => toast.error(licenseErrorMessage(error, t))
  });
  const deactivateMutation = useMutation({
    mutationFn: () => deactivateLicenseInstance(license.key, instanceToDeactivate!.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: licenseKeys.all });
      setInstanceToDeactivate(null);
      toast.success(t('pages.licenseKeysPage.instanceDeactivated'));
    },
    onError: (error) => toast.error(licenseErrorMessage(error, t))
  });
  const { table } = useDataTable({
    data: instances.items,
    columns: getInstanceColumns(
      (instance) => {
        setRenaming(instance);
        setInstanceName(instance.name);
      },
      setInstanceToDeactivate,
      t,
      dateLocale
    ),
    pageCount: Math.max(1, Math.ceil(instanceTotal / limit)),
    shallow: true
  });
  const isActive = license.status === 'active';
  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-4'>
        <Link
          className='text-muted-foreground hover:text-foreground text-sm'
          href='/dashboard/sales/license-keys'
        >
          ‹ {t('pages.licenseKeysPage.title')}
        </Link>
        {(isActive || license.status === 'disabled') && (
          <Button
            variant={isActive ? 'destructive' : 'default'}
            size='sm'
            onClick={() => setConfirmOpen(true)}
          >
            {isActive ? t('pages.licenseKeysPage.disableKey') : t('pages.licenseKeysPage.enable')}
          </Button>
        )}
      </div>
      <dl className='bg-muted/60 grid gap-6 rounded-lg p-5 sm:grid-cols-2 xl:grid-cols-4'>
        <DetailField label={t('pages.licenseKeysPage.key')}>{license.key}</DetailField>
        <DetailField label={t('pages.licenseKeysPage.status')}>
          <span
            className={
              isActive
                ? 'rounded border border-green-200 bg-green-50 px-2 py-0.5 text-xs text-green-700'
                : 'rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-700'
            }
          >
            {t(`pages.licenseKeysPage.${license.status}`)}
          </span>
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.productId')}>{license.product_id}</DetailField>
        <DetailField label={t('pages.licenseKeysPage.instanceCount')}>
          {license.instances_count}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.activationLimit')}>
          {license.activations_limit ?? t('pages.licenseKeysPage.unlimited')}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.customerId')}>
          {license.customer_id}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.expiryDate')}>
          {license.expires_at
            ? new Date(license.expires_at).toLocaleString(dateLocale)
            : t('pages.licenseKeysPage.neverExpires')}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.createdDate')}>
          {new Date(license.created_at).toLocaleString(dateLocale)}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.paymentId')}>
          {license.payment_id ?? '—'}
        </DetailField>
        <DetailField label={t('pages.licenseKeysPage.productType')}>
          {['one_time', 'subscription', 'usage'].includes(license.product_type)
            ? t(
                `pages.licenseKeysPage.${license.product_type === 'one_time' ? 'oneTime' : license.product_type}`
              )
            : license.product_type}
        </DetailField>
      </dl>
      <DataTable
        table={table}
        fitContent
        emptyMessage={t('pages.licenseKeysPage.noData')}
        paginationLabels={{
          rowsPerPage: t('pages.licenseKeysPage.rowsPerPage'),
          page: t('pages.licenseKeysPage.page'),
          total: (count) => t('pages.licenseKeysPage.totalRows', { count }),
          selected: (count) => t('pages.licenseKeysPage.selectedRows', { count })
        }}
      >
        <DataTableViewOptions
          table={table}
          label={t('pages.licenseKeysPage.editColumns')}
          searchPlaceholder={t('pages.licenseKeysPage.searchColumns')}
          emptyMessage={t('pages.licenseKeysPage.noColumns')}
        />
      </DataTable>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent size='sm'>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(
                isActive
                  ? 'pages.licenseKeysPage.disableConfirm'
                  : 'pages.licenseKeysPage.enableConfirm'
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                isActive
                  ? 'pages.licenseKeysPage.disableDescription'
                  : 'pages.licenseKeysPage.enableDescription'
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('pages.licenseKeysPage.close')}</AlertDialogCancel>
            <AlertDialogAction
              variant={isActive ? 'destructive' : 'default'}
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(isActive)}
            >
              {t(isActive ? 'pages.licenseKeysPage.disable' : 'pages.licenseKeysPage.enable')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={renaming !== null} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('pages.licenseKeysPage.renameInstance')}</DialogTitle>
            <DialogDescription>{t('pages.licenseKeysPage.renameDescription')}</DialogDescription>
          </DialogHeader>
          <form
            className='space-y-4'
            onSubmit={(event) => {
              event.preventDefault();
              if (instanceName.trim()) renameMutation.mutate();
            }}
          >
            <div className='space-y-2'>
              <Label htmlFor='instance-name'>{t('pages.licenseKeysPage.instanceName')}</Label>
              <Input
                id='instance-name'
                required
                maxLength={255}
                value={instanceName}
                onChange={(event) => setInstanceName(event.target.value)}
              />
            </div>
            <Button type='submit' className='w-full' disabled={renameMutation.isPending}>
              {t('pages.licenseKeysPage.save')}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={instanceToDeactivate !== null}
        onOpenChange={(open) => !open && setInstanceToDeactivate(null)}
      >
        <AlertDialogContent size='sm'>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pages.licenseKeysPage.deactivateConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('pages.licenseKeysPage.deactivateDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('pages.licenseKeysPage.close')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={deactivateMutation.isPending}
              onClick={() => deactivateMutation.mutate()}
            >
              {t('pages.licenseKeysPage.deactivate')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
