'use client';

import { useEffect, useMemo, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import APIKeysPageSkeleton from './api-keys-page-skeleton';
import {
  APIKeyPermissionsSheet,
  emptyAPIKeyPermissions,
  permissionSummary
} from './api-key-permissions-sheet';
import {
  createAPIKey,
  getAPIKeys,
  revokeAPIKey,
  updateAPIKeyPermissions,
  type APIKey,
  type APIKeyEnvironment,
  type APIKeyPermissions,
  type CreatedAPIKey
} from '../api-keys';

type SortField = 'createdAt' | 'expiresAt';
type ColumnKey = 'name' | 'createdAt' | 'expiresAt' | 'access';

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function apiKeyExpiryDate(createdAt: string): Date {
  const expiry = new Date(createdAt);
  expiry.setUTCFullYear(expiry.getUTCFullYear() + 10);
  return expiry;
}

export default function APIKeysPage() {
  const { locale, t } = useI18n();
  const [keys, setKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [environment, setEnvironment] = useState<APIKeyEnvironment>('live');
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<APIKey | null>(null);
  const [permissionSheetMode, setPermissionSheetMode] = useState<'preview' | 'edit'>('preview');
  const [created, setCreated] = useState<CreatedAPIKey | null>(null);
  const [confirmKey, setConfirmKey] = useState<APIKey | null>(null);
  const [pending, setPending] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10);
  const [sort, setSort] = useState<{ field: SortField; direction: 'asc' | 'desc' }>({
    field: 'createdAt',
    direction: 'desc'
  });
  const [error, setError] = useState('');
  const [visibleColumns, setVisibleColumns] = useState<Record<ColumnKey, boolean>>({
    name: true,
    createdAt: true,
    expiresAt: true,
    access: true
  });
  const columnLabels: Record<ColumnKey, string> = {
    name: t('pages.developer.apiKeys.name'),
    createdAt: t('pages.developer.apiKeys.created'),
    expiresAt: t('pages.developer.apiKeys.expires'),
    access: t('pages.developer.apiKeys.access')
  };

  useEffect(() => {
    setLoading(true);
    setPageIndex(0);
    void getAPIKeys(environment)
      .then(setKeys)
      .catch((value: unknown) => setError(value instanceof Error ? value.message : 'Error'))
      .finally(() => setLoading(false));
  }, [environment]);

  const sortedKeys = useMemo(
    () =>
      keys.toSorted((left, right) => {
        const leftValue =
          sort.field === 'createdAt'
            ? new Date(left.createdAt).getTime()
            : apiKeyExpiryDate(left.createdAt).getTime();
        const rightValue =
          sort.field === 'createdAt'
            ? new Date(right.createdAt).getTime()
            : apiKeyExpiryDate(right.createdAt).getTime();
        return sort.direction === 'asc' ? leftValue - rightValue : rightValue - leftValue;
      }),
    [keys, sort]
  );
  const pageCount = Math.max(1, Math.ceil(sortedKeys.length / pageSize));
  const visibleKeys = sortedKeys.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  const rangeStart = sortedKeys.length === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, sortedKeys.length);
  const activeColumns = (Object.keys(visibleColumns) as ColumnKey[]).filter(
    (column) => visibleColumns[column]
  );
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-GB';
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: '2-digit'
  };

  function toggleSort(field: SortField) {
    setPageIndex(0);
    setSort((current) => ({
      field,
      direction: current.field === field && current.direction === 'desc' ? 'asc' : 'desc'
    }));
  }

  async function submit(name: string, permissions: APIKeyPermissions) {
    setPending(true);
    try {
      const result = await createAPIKey({
        name,
        environment,
        writeEnabled: Object.values(permissions).some((value) => value === 'write'),
        permissions
      });
      setCreated(result);
      setCreateSheetOpen(false);
      setKeys((current) => [
        {
          id: result.publicId,
          name: result.name,
          environment: result.environment,
          writeEnabled: result.writeEnabled,
          permissions: result.permissions,
          createdAt: new Date().toISOString()
        },
        ...current
      ]);
      setPageIndex(0);
      toast.success(t('pages.developer.apiKeys.createSuccess'));
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Error');
      toast.error(t('pages.developer.apiKeys.createError'));
    } finally {
      setPending(false);
    }
  }

  async function savePermissions(permissions: APIKeyPermissions) {
    if (!selectedKey) return;
    setPending(true);
    try {
      await updateAPIKeyPermissions(selectedKey.id, permissions);
      const writeEnabled = Object.values(permissions).some((value) => value === 'write');
      setKeys((current) =>
        current.map((key) =>
          key.id === selectedKey.id ? { ...key, permissions, writeEnabled } : key
        )
      );
      setSelectedKey((current) => (current ? { ...current, permissions, writeEnabled } : null));
      setPermissionSheetMode('preview');
      toast.success(t('apiPermissions.permissionsUpdated'));
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Error');
      toast.error(t('apiPermissions.permissionsUpdateError'));
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!confirmKey) return;
    setPending(true);
    try {
      await revokeAPIKey(confirmKey.id);
      setKeys((current) => current.filter((key) => key.id !== confirmKey.id));
      setConfirmKey(null);
      toast.success(t('pages.developer.apiKeys.deleteSuccess'));
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Error');
      toast.error(t('pages.developer.apiKeys.deleteError'));
    } finally {
      setPending(false);
    }
  }

  if (loading) return <APIKeysPageSkeleton />;

  return (
    <PageContainer
      pageTitle={t('pages.developer.apiKeys.title')}
      pageDescription={t('pages.developer.apiKeys.description')}
    >
      <div className='space-y-5'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant='secondary' size='sm' className='hidden h-8 lg:flex' />}
            >
              <Icons.settings className='size-4' />
              {t('pages.developer.apiKeys.editColumns')}
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='w-56'>
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t('pages.developer.apiKeys.toggleColumns')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(Object.keys(visibleColumns) as ColumnKey[]).map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column}
                    checked={visibleColumns[column]}
                    onCheckedChange={(checked) =>
                      setVisibleColumns((current) => ({ ...current, [column]: checked === true }))
                    }
                    onSelect={(event) => event.preventDefault()}
                  >
                    {columnLabels[column]}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className='flex items-center gap-2'>
            <span className='hidden text-sm text-muted-foreground md:inline'>
              {t('pages.developer.apiKeys.keysCreated', { count: keys.length })}
            </span>
            <Select
              value={environment}
              onValueChange={(value) => setEnvironment(value as APIKeyEnvironment)}
            >
              <SelectTrigger
                className='h-9 w-24 text-sm'
                aria-label={t('pages.developer.apiKeys.environment')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='live'>{t('pages.developer.apiKeys.live')}</SelectItem>
                <SelectItem value='test'>{t('pages.developer.apiKeys.test')}</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={() => setCreateSheetOpen(true)}>
              <Icons.add className='size-4' />
              {t('pages.developer.apiKeys.add')}
            </Button>
          </div>
        </div>

        <div className='overflow-x-auto rounded-lg border'>
          <table className='w-full min-w-[780px] text-sm'>
            <thead className='bg-muted text-muted-foreground'>
              <tr className='border-b'>
                {visibleColumns.name && (
                  <th className='w-[20%] px-4 py-2 text-left font-medium'>{columnLabels.name}</th>
                )}
                {visibleColumns.createdAt && (
                  <th className='w-[20%] border-l px-4 py-2 text-left font-medium'>
                    <button
                      className='inline-flex items-center gap-2'
                      onClick={() => toggleSort('createdAt')}
                    >
                      {columnLabels.createdAt}
                      {sort.field === 'createdAt' && sort.direction === 'asc' ? (
                        <Icons.chevronUp className='size-4' />
                      ) : (
                        <Icons.chevronDown className='size-4' />
                      )}
                    </button>
                  </th>
                )}
                {visibleColumns.expiresAt && (
                  <th className='w-[20%] border-l px-4 py-2 text-left font-medium'>
                    <button
                      className='inline-flex items-center gap-2'
                      onClick={() => toggleSort('expiresAt')}
                    >
                      {columnLabels.expiresAt}
                      {sort.field === 'expiresAt' && sort.direction === 'asc' ? (
                        <Icons.chevronUp className='size-4' />
                      ) : (
                        <Icons.chevronDown className='size-4' />
                      )}
                    </button>
                  </th>
                )}
                {visibleColumns.access && (
                  <th className='border-l px-4 py-2 text-left font-medium'>
                    {columnLabels.access}
                  </th>
                )}
                <th className='w-20 border-l px-4 py-2 text-right font-medium'>
                  {t('pages.developer.apiKeys.actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleKeys.map((key) => (
                <tr className='border-b last:border-b-0 hover:bg-muted/30' key={key.id}>
                  {visibleColumns.name && (
                    <td className='px-4 py-2.5 font-medium text-foreground'>{key.name}</td>
                  )}
                  {visibleColumns.createdAt && (
                    <td className='border-l px-4 py-2.5'>
                      {new Date(key.createdAt).toLocaleDateString(dateLocale, dateOptions)}
                    </td>
                  )}
                  {visibleColumns.expiresAt && (
                    <td className='border-l px-4 py-2.5'>
                      {apiKeyExpiryDate(key.createdAt).toLocaleDateString(dateLocale, dateOptions)}
                    </td>
                  )}
                  {visibleColumns.access && (
                    <td className='border-l px-4 py-2.5'>
                      <button
                        type='button'
                        onClick={() => {
                          setSelectedKey(key);
                          setPermissionSheetMode('preview');
                        }}
                        className='inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 text-xs text-foreground hover:bg-muted'
                      >
                        {permissionSummary(key.permissions, t)}
                        <Icons.chevronRight className='size-3.5 text-muted-foreground' />
                      </button>
                    </td>
                  )}
                  <td className='border-l px-4 py-1.5 text-right'>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label={t('pages.developer.apiKeys.actions')}
                        render={
                          <Button
                            variant='ghost'
                            size='icon-sm'
                            aria-label={t('pages.developer.apiKeys.actions')}
                          />
                        }
                      >
                        <Icons.ellipsis className='size-4' />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='end'>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedKey(key);
                            setPermissionSheetMode('edit');
                          }}
                        >
                          <Icons.edit className='size-4' />
                          {t('apiPermissions.editTitle')}
                        </DropdownMenuItem>
                        <DropdownMenuItem variant='destructive' onClick={() => setConfirmKey(key)}>
                          <Icons.trash className='size-4' />
                          {t('pages.developer.apiKeys.delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {sortedKeys.length === 0 && (
                <tr>
                  <td
                    className='px-4 py-12 text-center text-muted-foreground'
                    colSpan={activeColumns.length + 1}
                  >
                    {t('pages.developer.apiKeys.empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
          <div className='flex items-center gap-2 text-muted-foreground'>
            <span>{t('pages.developer.apiKeys.rowsPerPage')}</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setPageSize(Number(value) as (typeof PAGE_SIZE_OPTIONS)[number]);
                setPageIndex(0);
              }}
            >
              <SelectTrigger className='h-8 w-[4.25rem] text-xs'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent side='top'>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex items-center gap-3'>
            <span className='text-muted-foreground'>
              {t('pages.developer.apiKeys.viewing', {
                start: rangeStart,
                end: rangeEnd,
                total: sortedKeys.length
              })}
            </span>
            <div className='flex items-center gap-1'>
              <Button
                variant='secondary'
                size='icon-sm'
                aria-label={t('pages.developer.apiKeys.previousPage')}
                disabled={pageIndex === 0}
                onClick={() => setPageIndex((current) => current - 1)}
              >
                <Icons.chevronLeft className='size-4' />
              </Button>
              <Button
                variant='secondary'
                size='icon-sm'
                aria-label={t('pages.developer.apiKeys.nextPage')}
                disabled={pageIndex >= pageCount - 1}
                onClick={() => setPageIndex((current) => current + 1)}
              >
                <Icons.chevronRight className='size-4' />
              </Button>
            </div>
          </div>
        </div>
        {error && <p className='text-destructive text-sm'>{error}</p>}
      </div>

      <Dialog
        open={Boolean(created || confirmKey)}
        onOpenChange={(value) => {
          if (!value) {
            setCreated(null);
            setConfirmKey(null);
          }
        }}
      >
        <DialogContent
          className={cn(
            'w-full max-w-[calc(100%-2rem)]',
            created ? 'sm:max-w-[700px]' : 'sm:max-w-md'
          )}
        >
          {created ? (
            <>
              <div className='bg-muted flex size-10 items-center justify-center rounded-full'>
                <Icons.copy />
              </div>
              <DialogTitle>
                {t('pages.developer.apiKeys.createdTitle', { name: created.name })}
              </DialogTitle>
              <div className='bg-muted flex items-center gap-2 rounded-md p-3 font-mono text-xs'>
                <span className='min-w-0 flex-1 overflow-x-auto whitespace-nowrap'>
                  {created.secret}
                </span>
                <button
                  className='text-muted-foreground hover:text-foreground inline-flex shrink-0'
                  onClick={() => void navigator.clipboard.writeText(created.secret)}
                  aria-label={t('pages.developer.apiKeys.copy')}
                >
                  <Icons.copy />
                </button>
              </div>
              <p className='text-muted-foreground text-sm'>{t('pages.developer.apiKeys.once')}</p>
              <div className='flex gap-2'>
                <Button className='flex-1' variant='outline' onClick={() => setCreated(null)}>
                  {t('pages.developer.apiKeys.close')}
                </Button>
                <Button
                  className='flex-1'
                  onClick={() => void navigator.clipboard.writeText(created.secret)}
                >
                  {t('pages.developer.apiKeys.copyButton')}
                </Button>
              </div>
            </>
          ) : confirmKey ? (
            <>
              <div className='bg-destructive/10 text-destructive flex size-10 items-center justify-center rounded-full'>
                <Icons.trash />
              </div>
              <DialogTitle>{t('pages.developer.apiKeys.deleteTitle')}</DialogTitle>
              <DialogDescription>
                {t('pages.developer.apiKeys.deleteDescription')}
              </DialogDescription>
              <div className='flex gap-2'>
                <Button className='flex-1' variant='outline' onClick={() => setConfirmKey(null)}>
                  {t('pages.developer.apiKeys.close')}
                </Button>
                <Button
                  className='bg-destructive hover:bg-destructive/90 flex-1'
                  disabled={pending}
                  onClick={() => void remove()}
                >
                  {t('pages.developer.apiKeys.delete')}
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <APIKeyPermissionsSheet
        open={createSheetOpen}
        mode='create'
        pending={pending}
        onOpenChange={setCreateSheetOpen}
        onCreate={(newName, permissions) => void submit(newName, permissions)}
      />
      <APIKeyPermissionsSheet
        open={Boolean(selectedKey)}
        mode={permissionSheetMode}
        name={selectedKey?.name}
        permissions={selectedKey?.permissions ?? emptyAPIKeyPermissions()}
        pending={pending}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedKey(null);
        }}
        onSave={(permissions) => void savePermissions(permissions)}
        onEdit={() => setPermissionSheetMode('edit')}
      />
    </PageContainer>
  );
}
