'use client';

import {
  IconAdjustmentsHorizontal,
  IconChevronLeft,
  IconChevronRight,
  IconCreditCard,
  IconDots,
  IconEdit,
  IconPlus,
  IconSearch
} from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useI18n } from '@/i18n/provider';
import { toast } from 'sonner';
import type { CreditBalance, CreditRecord } from '../credit-types';
import { generateCreditEntityId } from '../credit-types';
import CreditForm from './credit-form';

const CREDITS_STORAGE_KEY = 'hakede:credits';

export default function CreditsPage() {
  const { t } = useI18n();
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [editCredit, setEditCredit] = useState<CreditRecord | null>(null);
  const [credits, setCredits] = useState<CreditRecord[]>([]);
  const [nextCreditCursor, setNextCreditCursor] = useState<string | null>(null);
  const [loadingMoreCredits, setLoadingMoreCredits] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasHydratedCredits, setHasHydratedCredits] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const selectedCredit = useMemo(
    () => credits.find((credit) => credit.id === selectedId) ?? credits[0] ?? null,
    [credits, selectedId]
  );
  const visibleCredits = credits.filter((credit) =>
    view === 'archived' ? credit.archived === true : credit.archived !== true
  );

  useEffect(() => {
    async function loadCredits() {
      try {
        const response = await fetch('/api/credits', { cache: 'no-store' });
        if (!response.ok) throw new Error(`Credit request failed: ${response.status}`);

        const payload: unknown = await response.json();
        if (typeof payload === 'object' && payload !== null && 'next_cursor' in payload) {
          setNextCreditCursor(typeof payload.next_cursor === 'string' ? payload.next_cursor : null);
        }
        const items =
          typeof payload === 'object' && payload !== null && 'items' in payload
            ? payload.items
            : [];
        const restored = Array.isArray(items)
          ? items
              .filter(
                (item): item is Record<string, unknown> => typeof item === 'object' && item !== null
              )
              .map((item) => normalizeCredit(item))
              .filter((credit): credit is CreditRecord => credit !== null)
          : [];

        setCredits(restored);
        window.localStorage.setItem(CREDITS_STORAGE_KEY, JSON.stringify(restored));
      } catch (error) {
        console.error('Failed to load credits from the API', error);
        const stored = window.localStorage.getItem(CREDITS_STORAGE_KEY);
        if (stored) {
          try {
            const parsed: unknown = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              setCredits(
                parsed
                  .filter(
                    (item): item is Record<string, unknown> =>
                      typeof item === 'object' && item !== null
                  )
                  .map((item) => normalizeCredit(item))
                  .filter((credit): credit is CreditRecord => credit !== null)
              );
            }
          } catch (storageError) {
            console.error('Failed to restore cached credits', storageError);
          }
        }
      } finally {
        setHasHydratedCredits(true);
        setIsLoading(false);
      }
    }

    void loadCredits();
  }, []);

  async function loadMoreCredits() {
    if (!nextCreditCursor || loadingMoreCredits) return;
    setLoadingMoreCredits(true);
    try {
      const response = await fetch(`/api/credits?before=${encodeURIComponent(nextCreditCursor)}`, {
        cache: 'no-store'
      });
      if (!response.ok) throw new Error(`Credit request failed: ${response.status}`);
      const payload = (await response.json()) as {
        items?: Record<string, unknown>[];
        next_cursor?: string | null;
      };
      const nextItems = (payload.items ?? [])
        .map((item) => normalizeCredit(item))
        .filter((credit): credit is CreditRecord => credit !== null);
      setCredits((current) => [...current, ...nextItems]);
      setNextCreditCursor(payload.next_cursor ?? null);
    } catch {
      toast.error(t('pages.products.creditLoadFailed'));
    } finally {
      setLoadingMoreCredits(false);
    }
  }

  useEffect(() => {
    if (!hasHydratedCredits) return;
    window.localStorage.setItem(CREDITS_STORAGE_KEY, JSON.stringify(credits));
  }, [credits, hasHydratedCredits]);

  if (isLoading) {
    return (
      <PageContainer pageTitle={t('pages.products.credits')}>
        <CreditsPageSkeleton />
      </PageContainer>
    );
  }

  function handleCreated(credit: CreditRecord) {
    setCredits((current) => [...current, credit]);
    setSelectedId(credit.id);
    setCreateOpen(false);
  }

  function handleUpdated(credit: CreditRecord) {
    setCredits((current) =>
      current.map((item) => (item.id === credit.id ? { ...item, ...credit } : item))
    );
    setEditCredit(null);
    toast.success(t('pages.products.creditUpdated'));
  }

  async function copyCreditId(credit: CreditRecord) {
    try {
      await navigator.clipboard.writeText(credit.entityId);
      toast.success(t('pages.products.creditIdCopied'));
    } catch {
      toast.error(t('pages.products.creditIdCopyFailed'));
    }
  }

  function archiveCredit(credit: CreditRecord) {
    setCredits((current) =>
      current.map((item) =>
        item.id === credit.id ? { ...item, archived: view !== 'archived' } : item
      )
    );
    if (selectedId === credit.id) setSelectedId(null);
    toast.success(
      view === 'archived' ? t('pages.products.creditRestored') : t('pages.products.creditArchived')
    );
  }

  return (
    <PageContainer pageTitle={t('pages.products.credits')}>
      <div className='grid min-h-[calc(100vh-9rem)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]'>
        <Card className='flex min-h-[560px] flex-col overflow-hidden py-0'>
          <div className='flex h-16 items-center justify-between border-b px-4'>
            <span className='text-sm font-medium'>{t('pages.products.credits')}</span>
            <div className='flex items-center gap-1'>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('pages.products.filterCredits')}
                    />
                  }
                >
                  <IconAdjustmentsHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem onClick={() => setView('active')}>
                    <span className='w-4'>{view === 'active' ? '✓' : ''}</span>
                    {t('pages.products.active')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setView('archived')}>
                    <span className='w-4'>{view === 'archived' ? '✓' : ''}</span>
                    {t('pages.products.archived')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {view === 'active' && (
                <Button
                  variant='secondary'
                  size='icon'
                  aria-label={t('pages.products.addCredit')}
                  onClick={() => setCreateOpen(true)}
                >
                  <IconPlus />
                </Button>
              )}
            </div>
          </div>

          <div className='flex-1 p-3'>
            {visibleCredits.length === 0 ? (
              <EmptyCredits archived={view === 'archived'} />
            ) : (
              <div className='space-y-2'>
                {visibleCredits.map((credit) => {
                  return (
                    <div
                      key={credit.id}
                      className={`group flex w-full items-start rounded-lg border text-left transition-colors ${selectedCredit?.id === credit.id ? 'bg-muted/70 border-border' : 'hover:bg-muted/40'}`}
                    >
                      <button
                        type='button'
                        onClick={() => setSelectedId(credit.id)}
                        className='min-w-0 flex-1 p-3 text-left'
                      >
                        <span className='block truncate text-sm font-medium'>{credit.name}</span>
                        <span className='text-muted-foreground mt-2 flex items-center gap-1.5 text-sm'>
                          {credit.unitName} · {formatExpiry(credit.expiry, t)}
                        </span>
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant='ghost'
                              size='icon-sm'
                              className='mr-1 mt-2 shrink-0'
                              aria-label={t('pages.products.creditActions')}
                            />
                          }
                        >
                          <IconDots />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='min-w-52'>
                          <DropdownMenuItem
                            className='whitespace-nowrap'
                            onClick={() => void copyCreditId(credit)}
                          >
                            {t('pages.products.creditCopyId')}
                          </DropdownMenuItem>
                          <DropdownMenuItem className='whitespace-nowrap' disabled>
                            {t('pages.products.creditCopyToLive')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className='whitespace-nowrap'
                            onClick={() => archiveCredit(credit)}
                          >
                            {view === 'archived'
                              ? t('pages.products.creditRestore')
                              : t('pages.products.creditArchive')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}
                {nextCreditCursor && (
                  <Button
                    className='w-full'
                    variant='outline'
                    disabled={loadingMoreCredits}
                    onClick={() => void loadMoreCredits()}
                  >
                    {t('common.loadMore')}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className='min-h-[560px] overflow-hidden py-0'>
          {selectedCredit ? (
            <CreditDetails
              key={selectedCredit.id}
              credit={selectedCredit}
              onEdit={() => setEditCredit(selectedCredit)}
            />
          ) : (
            <EmptyCreditDetails />
          )}
        </Card>
      </div>

      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent className='flex w-full max-w-none flex-col gap-0 p-0 sm:!max-w-2xl'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.products.creditNewTitle')}</SheetTitle>
            <SheetDescription>{t('pages.products.creditNewDescription')}</SheetDescription>
          </SheetHeader>
          <CreditForm onCancel={() => setCreateOpen(false)} onCreated={handleCreated} />
        </SheetContent>
      </Sheet>

      <Sheet
        open={editCredit !== null}
        onOpenChange={(open) => {
          if (!open) setEditCredit(null);
        }}
      >
        <SheetContent className='flex w-full max-w-none flex-col gap-0 p-0 sm:!max-w-2xl'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.products.creditEditTitle')}</SheetTitle>
            <SheetDescription>{t('pages.products.creditEditDescription')}</SheetDescription>
          </SheetHeader>
          {editCredit && (
            <CreditForm
              key={editCredit.id}
              initialCredit={editCredit}
              onCancel={() => setEditCredit(null)}
              onCreated={() => undefined}
              onSaved={handleUpdated}
            />
          )}
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}

function normalizeCredit(item: Record<string, unknown>): CreditRecord | null {
  if (typeof item.id !== 'string' || typeof item.name !== 'string') return null;

  const expiry =
    typeof item.expiry === 'number'
      ? item.expiry < 0
        ? 'never'
        : String(item.expiry)
      : typeof item.expiry === 'string'
        ? item.expiry
        : '30';

  return {
    id: item.id,
    name: item.name,
    unitName: typeof item.unitName === 'string' ? item.unitName : '',
    type:
      item.type === 'fiat' ||
      (item.type !== 'custom' && typeof item.currency === 'string' && item.currency !== '')
        ? 'fiat'
        : 'custom',
    currency: typeof item.currency === 'string' ? item.currency : '',
    expiry,
    entityId: typeof item.entityId === 'string' ? item.entityId : generateCreditEntityId(),
    customerCount: typeof item.customerCount === 'number' ? item.customerCount : 0,
    balances: Array.isArray(item.balances) ? item.balances : [],
    precision: typeof item.precision === 'number' ? item.precision : 2,
    rollover: item.rollover === true,
    rolloverPercentage: typeof item.rolloverPercentage === 'number' ? item.rolloverPercentage : 100,
    rolloverTimeframeCount:
      typeof item.rolloverTimeframeCount === 'number' ? item.rolloverTimeframeCount : 0,
    rolloverTimeframe:
      typeof item.rolloverTimeframe === 'string' ? item.rolloverTimeframe : 'Month',
    rolloverCount: typeof item.rolloverCount === 'number' ? item.rolloverCount : 0,
    overage: item.overage === true,
    overageLimit: typeof item.overageLimit === 'number' ? item.overageLimit : 0,
    pricePerUnit: typeof item.pricePerUnit === 'string' ? item.pricePerUnit : '',
    overageBehavior: typeof item.overageBehavior === 'string' ? item.overageBehavior : 'carry',
    archived: item.archived === true
  };
}

function CreditDetails({ credit, onEdit }: { credit: CreditRecord; onEdit: () => void }) {
  const { locale, t } = useI18n();
  const unitLabel = credit.unitName || credit.currency;
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [balances, setBalances] = useState<CreditBalance[]>([]);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput);
      setPageIndex(0);
      setCursors([null]);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: '20' });
    if (search) params.set('search', search);
    const cursor = cursors[pageIndex];
    if (cursor) params.set('before', cursor);
    setBalanceLoading(true);
    setBalanceError(false);
    void fetch(`/api/credits/${encodeURIComponent(credit.id)}/balances?${params}`, {
      signal: controller.signal,
      cache: 'no-store'
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load balances (${response.status})`);
        return response.json() as Promise<{ items: CreditBalance[]; next_cursor: string | null }>;
      })
      .then((data) => {
        setBalances(data.items);
        setNextCursor(data.next_cursor);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setBalanceError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBalanceLoading(false);
      });
    return () => controller.abort();
  }, [credit.id, search, pageIndex, cursors]);

  return (
    <div className='flex h-full min-h-[560px] flex-col'>
      <div className='flex items-start justify-between border-b px-6 py-5'>
        <div className='min-w-0'>
          <h2 className='truncate text-lg font-semibold'>{credit.name}</h2>
          <p className='text-muted-foreground mt-1 text-sm'>{unitLabel}</p>
          <p className='text-muted-foreground mt-3 font-mono text-xs'>
            {t('pages.products.creditEntityId')} {credit.entityId}
          </p>
        </div>
        <Button variant='secondary' size='sm' onClick={onEdit}>
          <IconEdit className='mr-1.5 size-4' />
          {t('pages.products.creditEdit')}
        </Button>
      </div>

      <div className='space-y-8 p-6'>
        <section className='space-y-3'>
          <h3 className='text-sm font-medium'>{t('pages.products.creditActivity')}</h3>
          <div className='rounded-xl border p-4'>
            <p className='text-muted-foreground text-xs'>
              {t('pages.products.creditTotalCustomers')}
            </p>
            <p className='mt-1 text-2xl font-semibold tabular-nums'>{credit.customerCount}</p>
          </div>
        </section>

        <section className='space-y-3'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <h3 className='text-sm font-medium'>{t('pages.products.creditCustomerBalances')}</h3>
            <div className='relative w-full sm:w-52'>
              <IconSearch className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2' />
              <Input
                className='h-9 pl-9'
                placeholder={t('pages.products.creditSearchCustomer')}
                aria-label={t('pages.products.creditSearchCustomer')}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
          </div>

          <div className='overflow-x-auto rounded-xl border'>
            <div className='min-w-[680px]'>
              <div className='grid grid-cols-[minmax(0,1.4fr)_minmax(100px,1fr)_minmax(100px,1fr)_minmax(130px,1.2fr)] gap-3 bg-muted/60 px-4 py-3 text-xs text-muted-foreground'>
                <span>{t('pages.products.creditCustomer')}</span>
                <span>{t('pages.products.creditBalance')}</span>
                <span>{t('pages.products.creditOverage')}</span>
                <span>{t('pages.products.creditLastTransaction')}</span>
              </div>
              {balanceLoading ? (
                <div className='space-y-3 px-4 py-4'>
                  {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className='h-10 w-full' />
                  ))}
                </div>
              ) : balanceError ? (
                <div className='text-destructive px-4 py-8 text-center text-sm'>
                  {t('pages.products.creditLoadFailed')}
                </div>
              ) : balances.length === 0 ? (
                <div className='text-muted-foreground px-4 py-8 text-center text-sm'>
                  {t('pages.products.creditNoCustomers')}
                </div>
              ) : (
                balances.map((balance) => (
                  <div
                    className='grid grid-cols-[minmax(0,1.4fr)_minmax(100px,1fr)_minmax(100px,1fr)_minmax(130px,1.2fr)] items-center gap-3 px-4 py-3 text-sm'
                    key={`${balance.customerEmail}-${balance.lastTransaction}`}
                  >
                    <div className='min-w-0'>
                      <p className='truncate font-medium'>{balance.customerName}</p>
                      <p className='text-muted-foreground truncate text-xs'>
                        {balance.customerEmail}
                      </p>
                    </div>
                    <span className='text-emerald-600 dark:text-emerald-400'>
                      {balance.balance} {unitLabel}
                    </span>
                    <span className='text-muted-foreground'>
                      {balance.overage} {unitLabel}
                    </span>
                    <span className='text-muted-foreground text-xs'>
                      {formatCreditDateTime(balance.lastTransaction, locale)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className='flex items-center justify-between gap-4 pt-1 text-sm'>
            <div className='text-muted-foreground flex items-center gap-2'>
              <span>{t('pages.products.creditRowsPerPage')}</span>
              <Button variant='outline' size='sm' disabled>
                10
                <IconChevronRight className='ml-1 size-3.5 rotate-90' />
              </Button>
            </div>
            <div className='text-muted-foreground flex items-center gap-2'>
              <span>{t('pages.products.creditViewing')}</span>
              <Button
                variant='outline'
                size='icon-sm'
                disabled={pageIndex === 0 || balanceLoading}
                aria-label='Previous page'
                onClick={() => setPageIndex((index) => index - 1)}
              >
                <IconChevronLeft />
              </Button>
              <Button
                variant='outline'
                size='icon-sm'
                disabled={!nextCursor || balanceLoading}
                aria-label='Next page'
                onClick={() => {
                  if (!nextCursor) return;
                  setCursors((current) => [...current.slice(0, pageIndex + 1), nextCursor]);
                  setPageIndex((index) => index + 1);
                }}
              >
                <IconChevronRight />
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function formatExpiry(expiry: string, t: (key: string) => string) {
  if (expiry === 'never') return t('pages.products.creditExpiryNever');
  if (expiry === 'custom') return t('pages.products.creditExpiryCustom');
  return `${t('pages.products.creditExpiresIn')} ${expiry}${t('pages.products.creditExpiryDaysSuffix')}`;
}

function formatCreditDateTime(value: string | null, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function CreditsPageSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading credits'
      className='grid min-h-[calc(100vh-9rem)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]'
    >
      <Card className='flex min-h-[560px] flex-col overflow-hidden py-0'>
        <div className='flex h-16 items-center justify-between border-b px-4'>
          <Skeleton className='h-4 w-16' />
          <div className='flex items-center gap-2'>
            <Skeleton className='size-4 rounded' />
            <Skeleton className='size-10 rounded-md' />
          </div>
        </div>
        <div className='flex flex-1 flex-col gap-4 p-4'>
          {Array.from({ length: 8 }, (_, index) => (
            <div className='rounded-lg border p-3' key={index}>
              <Skeleton className='h-4 w-3/4' />
              <Skeleton className='mt-3 h-3 w-1/3' />
            </div>
          ))}
        </div>
      </Card>
      <Card className='min-h-[560px] overflow-hidden py-0'>
        <div className='flex items-start justify-between border-b px-6 py-6'>
          <div className='space-y-3'>
            <Skeleton className='h-6 w-36' />
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-3 w-56' />
          </div>
          <Skeleton className='h-9 w-20 rounded-md' />
        </div>
        <div className='space-y-6 p-6'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-20 rounded-xl' />
          <div className='flex items-center justify-between gap-4'>
            <Skeleton className='h-4 w-36' />
            <Skeleton className='h-9 w-52 rounded-md' />
          </div>
          <div className='overflow-hidden rounded-lg border'>
            <Skeleton className='h-12 rounded-none' />
            {Array.from({ length: 3 }, (_, index) => (
              <div className='flex h-16 items-center gap-6 border-t px-4' key={index}>
                <Skeleton className='h-4 w-1/4' />
                <Skeleton className='h-4 w-1/5' />
                <Skeleton className='h-4 w-1/5' />
                <Skeleton className='h-4 w-1/6' />
              </div>
            ))}
          </div>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-8 w-28 rounded-md' />
            <Skeleton className='h-4 w-32' />
          </div>
        </div>
      </Card>
    </div>
  );
}

function EmptyCredits({ archived }: { archived: boolean }) {
  const { t } = useI18n();

  return (
    <div className='flex h-full min-h-[480px] items-center justify-center text-center'>
      <div>
        <div className='bg-muted mx-auto mb-4 flex size-12 items-center justify-center rounded-full'>
          <IconCreditCard className='text-muted-foreground size-5' />
        </div>
        <p className='text-sm font-medium'>
          {t(archived ? 'pages.products.noArchivedCredits' : 'pages.products.noCreditsYet')}
        </p>
        {!archived && (
          <p className='text-muted-foreground mt-1 text-sm'>
            {t('pages.products.createFirstCredit')}
          </p>
        )}
      </div>
    </div>
  );
}

function EmptyCreditDetails() {
  const { t } = useI18n();

  return (
    <div className='flex h-full min-h-[560px] flex-col items-center justify-center text-center'>
      <div className='bg-muted mb-4 flex size-16 items-center justify-center rounded-full'>
        <IconCreditCard className='text-muted-foreground size-8' />
      </div>
      <p className='text-sm font-medium'>{t('pages.products.noCreditSelected')}</p>
      <p className='text-muted-foreground mt-1 text-sm'>
        {t('pages.products.selectCreditToViewDetails')}
      </p>
    </div>
  );
}
