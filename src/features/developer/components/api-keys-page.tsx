'use client';

import { useEffect, useMemo, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { toast } from 'sonner';
import APIKeysPageSkeleton from './api-keys-page-skeleton';
import {
  createAPIKey,
  getAPIKeys,
  revokeAPIKey,
  type APIKey,
  type APIKeyEnvironment,
  type CreatedAPIKey
} from '../api-keys';

type SortField = 'createdAt' | 'expiresAt';
type ColumnKey = 'name' | 'createdAt' | 'expiresAt' | 'access';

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
  const [name, setName] = useState('');
  const [writeEnabled, setWriteEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<CreatedAPIKey | null>(null);
  const [confirmKey, setConfirmKey] = useState<APIKey | null>(null);
  const [pending, setPending] = useState(false);
  const [sort, setSort] = useState<{
    field: SortField;
    direction: 'asc' | 'desc';
  }>({ field: 'createdAt', direction: 'desc' });
  const [error, setError] = useState('');
  const [columnsOpen, setColumnsOpen] = useState(false);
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
    void getAPIKeys(environment)
      .then(setKeys)
      .catch((value: unknown) => setError(value instanceof Error ? value.message : 'Error'))
      .finally(() => setLoading(false));
  }, [environment]);
  const sortedKeys = useMemo(
    () =>
      [...keys].sort((a, b) => {
        const left = apiKeyExpiryDate(a.createdAt).getTime();
        const right = apiKeyExpiryDate(b.createdAt).getTime();
        return sort.direction === 'asc' ? left - right : right - left;
      }),
    [keys, sort]
  );
  function toggleSort(field: SortField) {
    setSort((current) => ({
      field,
      direction: current.field === field && current.direction === 'desc' ? 'asc' : 'desc'
    }));
  }
  function toggleColumn(column: ColumnKey) {
    setVisibleColumns((current) => ({ ...current, [column]: !current[column] }));
  }
  async function submit() {
    if (!name.trim()) return;
    setPending(true);
    try {
      const result = await createAPIKey({ name: name.trim(), environment, writeEnabled });
      setCreated(result);
      setOpen(false);
      setName('');
      setKeys((current) => [
        {
          id: result.publicId,
          name: result.name,
          environment: result.environment,
          writeEnabled: result.writeEnabled,
          createdAt: new Date().toISOString()
        },
        ...current
      ]);
      toast.success(t('pages.developer.apiKeys.createSuccess'));
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Error');
      toast.error(t('pages.developer.apiKeys.createError'));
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
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-GB';
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: '2-digit'
  };
  if (loading) {
    return <APIKeysPageSkeleton />;
  }
  return (
    <PageContainer
      pageTitle={t('pages.developer.apiKeys.title')}
      pageDescription={t('pages.developer.apiKeys.description')}
      contentClassName='mx-auto w-full max-w-[1280px]'
    >
      <div className='relative flex flex-wrap justify-between gap-2'>
        <div className='flex flex-wrap gap-2'>
          <Select
            value={environment}
            onValueChange={(value) => setEnvironment(value as APIKeyEnvironment)}
          >
            <SelectTrigger className='w-32' aria-label={t('pages.developer.apiKeys.environment')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='live'>{t('pages.developer.apiKeys.live')}</SelectItem>
              <SelectItem value='test'>{t('pages.developer.apiKeys.test')}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant='outline' onClick={() => setColumnsOpen((current) => !current)}>
            {t('pages.developer.apiKeys.editColumns')}
          </Button>
        </div>
        <Button onClick={() => setOpen(true)}>{t('pages.developer.apiKeys.add')}</Button>
        {columnsOpen && (
          <div className='bg-popover absolute top-full left-0 z-10 mt-2 w-56 rounded-md border p-2 shadow-md'>
            <p className='text-muted-foreground px-2 py-1 text-xs font-medium'>
              {t('pages.developer.apiKeys.toggleColumns')}
            </p>
            {(['name', 'createdAt', 'expiresAt', 'access'] as ColumnKey[]).map((column) => (
              <label
                key={column}
                className='hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm'
              >
                <input
                  type='checkbox'
                  checked={visibleColumns[column]}
                  onChange={() => toggleColumn(column)}
                />
                {columnLabels[column]}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className='mt-4 overflow-hidden rounded-lg border'>
        <table className='w-full text-sm [&_th:not(:last-child)]:border-r [&_th:not(:last-child)]:border-border'>
          <thead className='bg-muted'>
            <tr>
              {visibleColumns.name && (
                <th className='p-3 text-left'>{t('pages.developer.apiKeys.name')}</th>
              )}
              {visibleColumns.createdAt && (
                <th className='p-3 text-left'>
                  <button
                    className='inline-flex items-center gap-2'
                    onClick={() => toggleSort('createdAt')}
                  >
                    {t('pages.developer.apiKeys.created')}
                    <Icons.chevronDown
                      className={
                        sort.field === 'createdAt' && sort.direction === 'asc' ? 'rotate-180' : ''
                      }
                    />
                  </button>
                </th>
              )}
              {visibleColumns.expiresAt && (
                <th className='p-3 text-left'>
                  <button
                    className='inline-flex items-center gap-2'
                    onClick={() => toggleSort('expiresAt')}
                  >
                    {t('pages.developer.apiKeys.expires')}
                    <Icons.chevronDown
                      className={
                        sort.field === 'expiresAt' && sort.direction === 'asc' ? 'rotate-180' : ''
                      }
                    />
                  </button>
                </th>
              )}
              {visibleColumns.access && (
                <th className='p-3 text-left'>{t('pages.developer.apiKeys.access')}</th>
              )}
              <th className='w-12 p-3' />
            </tr>
          </thead>
          <tbody>
            {sortedKeys.map((key) => (
              <tr className='border-t' key={key.id}>
                {visibleColumns.name && <td className='p-3'>{key.name}</td>}
                {visibleColumns.createdAt && (
                  <td className='p-3'>
                    {new Date(key.createdAt).toLocaleString(dateLocale, {
                      ...dateOptions,
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: false,
                      timeZone: 'UTC'
                    })}
                  </td>
                )}
                {visibleColumns.expiresAt && (
                  <td className='p-3'>
                    {apiKeyExpiryDate(key.createdAt).toLocaleDateString(dateLocale, dateOptions)}
                  </td>
                )}
                {visibleColumns.access && (
                  <td className='p-3'>
                    <span className='rounded border border-green-200 bg-green-50 px-2 py-1 text-xs text-green-700'>
                      {key.writeEnabled
                        ? t('pages.developer.apiKeys.readWrite')
                        : t('pages.developer.apiKeys.readOnly')}
                    </span>
                  </td>
                )}
                <td className='p-3'>
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('pages.developer.apiKeys.delete')}
                    onClick={() => setConfirmKey(key)}
                  >
                    <Icons.trash />
                  </Button>
                </td>
              </tr>
            ))}
            {keys.length === 0 && (
              <tr>
                <td
                  className='p-8 text-center text-muted-foreground'
                  colSpan={Object.values(visibleColumns).filter(Boolean).length + 1}
                >
                  {t('pages.developer.apiKeys.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {error && <p className='text-destructive mt-2 text-sm'>{error}</p>}
      <Dialog
        open={Boolean(open || created || confirmKey)}
        onOpenChange={(value) => {
          if (!value) {
            setOpen(false);
            setCreated(null);
            setConfirmKey(null);
          }
        }}
      >
        <DialogContent className='w-[700px] max-w-[calc(100%-2rem)] sm:max-w-[700px]'>
          {created ? (
            <>
              <div className='bg-muted flex size-10 items-center justify-center rounded-full'>
                <Icons.copy />
              </div>
              <DialogTitle>
                {t('pages.developer.apiKeys.createdTitle', {
                  name: created.name
                })}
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
          ) : (
            <>
              <DialogTitle>{t('pages.developer.apiKeys.createTitle')}</DialogTitle>
              <label className='grid gap-2 text-sm'>
                {t('pages.developer.apiKeys.keyName')}
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('pages.developer.apiKeys.placeholder')}
                />
              </label>
              <label className='flex items-center gap-2 text-sm'>
                <Checkbox
                  checked={writeEnabled}
                  onCheckedChange={(value) => setWriteEnabled(value === true)}
                />
                {t('pages.developer.apiKeys.writeAccess')}
              </label>
              <Button disabled={pending || !name.trim()} onClick={() => void submit()}>
                {t('pages.developer.apiKeys.create')}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
