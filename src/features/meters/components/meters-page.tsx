'use client';

import { useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { IconAdjustmentsHorizontal, IconCalendar, IconGauge, IconPlus } from '@tabler/icons-react';
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { DateRange } from 'react-day-picker';
import { tr as turkishDateLocale } from 'date-fns/locale';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useI18n } from '@/i18n/provider';
import { archiveMeter, createMeter, getMeters, unarchiveMeter } from '../api/service';
import {
  meterCustomersQueryOptions,
  meterEventsQueryOptions,
  meterUsageQueryOptions,
  meterKeys
} from '../api/queries';
import type { Meter } from '../api/types';
import MeterForm from './meter-form';

export default function MetersPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsMeter, setDetailsMeter] = useState<Meter | null>(null);
  const [confirmation, setConfirmation] = useState<{
    action: 'copy' | 'archive' | 'restore';
    meter: Meter;
  } | null>(null);
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: meterKeys.list(view),
      queryFn: ({ pageParam }) => getMeters(view, { before: pageParam }),
      initialPageParam: '',
      getNextPageParam: (page) => page.next_cursor ?? undefined
    });
  const meters = data?.pages.flatMap((page) => page.items) ?? [];
  const selected = meters.find((meter) => meter.id === selectedId) ?? null;

  function openCreateSheet() {
    setSheetOpen(true);
  }

  function selectView(nextView: 'active' | 'archived') {
    setView(nextView);
    setSelectedId(null);
    setFilterMenuOpen(false);
    void queryClient.invalidateQueries({ queryKey: meterKeys.list(nextView) });
  }

  async function duplicateMeter(meter: Meter) {
    try {
      await createMeter({
        name: `${meter.name} Copy`,
        description: meter.description,
        event_name: `${meter.event_name}.copy.${Date.now()}`,
        measurement_unit: meter.measurement_unit,
        aggregation_type: meter.aggregation.type,
        aggregation_key: meter.aggregation.key,
        filter_enabled: Boolean(meter.filter),
        filter: meter.filter ?? { conjunction: 'and', groups: [] }
      });
      toast.success(t('pages.products.meterCopied'));
      await queryClient.invalidateQueries({ queryKey: meterKeys.all });
    } catch {
      toast.error(t('pages.products.meterCopyError'));
    }
  }

  async function changeArchiveState(meter: Meter) {
    try {
      if (meter.status === 'active') await archiveMeter(meter.id);
      else await unarchiveMeter(meter.id);
      toast.success(
        meter.status === 'active'
          ? t('pages.products.meterArchived')
          : t('pages.products.meterRestored')
      );
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: meterKeys.all });
    } catch {
      toast.error(t('pages.products.meterStatusError'));
    }
  }

  async function copyMeterId(meter: Meter) {
    try {
      await navigator.clipboard.writeText(meter.id);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = meter.id;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    toast.success(t('pages.products.meterIdCopied'));
  }

  if (isLoading) {
    return (
      <PageContainer pageTitle={t('pages.products.meters')}>
        <MetersPageSkeleton />
      </PageContainer>
    );
  }

  return (
    <PageContainer pageTitle={t('pages.products.meters')}>
      <div className='grid min-h-[calc(100vh-9rem)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]'>
        <Card className='flex min-h-[560px] flex-col overflow-hidden py-0'>
          <div className='flex h-16 items-center justify-between border-b px-4'>
            <span className='text-sm font-medium'>{t('pages.products.measurements')}</span>
            <div className='flex items-center gap-1'>
              <DropdownMenu open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('pages.products.filterMeters')}
                    />
                  }
                >
                  <IconAdjustmentsHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem onClick={() => selectView('active')}>
                    <span className='w-4'>{view === 'active' ? '✓' : ''}</span>
                    {t('pages.products.active')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => selectView('archived')}>
                    <span className='w-4'>{view === 'archived' ? '✓' : ''}</span>
                    {t('pages.products.archived')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {view === 'active' && (
                <Button
                  variant='secondary'
                  size='icon'
                  onClick={openCreateSheet}
                  aria-label={t('pages.products.newMeter')}
                >
                  <IconPlus />
                </Button>
              )}
            </div>
          </div>
          <div className='flex flex-1 flex-col p-4'>
            {isError ? (
              <p className='text-destructive px-2 py-4 text-sm'>
                {t('pages.products.metersLoadError')}
              </p>
            ) : meters.length === 0 ? (
              <EmptyMeters archived={view === 'archived'} onCreate={openCreateSheet} />
            ) : (
              <div className='space-y-2'>
                {meters.map((meter) => (
                  <div
                    role='button'
                    tabIndex={0}
                    key={meter.id}
                    onClick={() => setSelectedId(meter.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedId(meter.id);
                      }
                    }}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${selected?.id === meter.id ? 'bg-muted border-primary/20' : 'hover:bg-muted/60'}`}
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <span className='truncate text-sm font-medium'>{meter.name}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <button
                              type='button'
                              aria-label={t('pages.products.meterActions')}
                              className='text-muted-foreground hover:text-foreground cursor-pointer rounded p-1'
                              onClick={(event) => event.stopPropagation()}
                            >
                              ⋮
                            </button>
                          }
                        />
                        <DropdownMenuContent align='end' className='min-w-44'>
                          <DropdownMenuItem
                            onClick={() => {
                              setDetailsMeter(meter);
                              setDetailsOpen(true);
                            }}
                          >
                            {t('pages.products.viewMeterDetails')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setConfirmation({ action: 'copy', meter })}
                          >
                            {t('pages.products.copyMeter')}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void copyMeterId(meter)}>
                            {t('pages.products.copyMeterId')}
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled onClick={() => void duplicateMeter(meter)}>
                            {t('pages.products.copyToLiveMode')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() =>
                              setConfirmation({
                                action: meter.status === 'active' ? 'archive' : 'restore',
                                meter
                              })
                            }
                          >
                            {meter.status === 'active'
                              ? t('pages.products.archiveMeter')
                              : t('pages.products.restoreMeter')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <span className='text-muted-foreground mt-2 block text-sm'>
                      {meter.aggregation.type}
                    </span>
                  </div>
                ))}
                {hasNextPage && (
                  <Button
                    className='w-full'
                    variant='outline'
                    disabled={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                  >
                    {t('common.loadMore')}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className='min-h-[560px] overflow-hidden py-0'>
          {selected ? <MeterDetails meter={selected} /> : <NoMeterSelected />}
        </Card>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className='flex w-full max-w-none flex-col gap-0 overflow-y-auto p-0 sm:!max-w-2xl lg:!max-w-4xl xl:!max-w-6xl'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.products.newMeter')}</SheetTitle>
            <SheetDescription>{t('pages.products.newMeterDescription')}</SheetDescription>
          </SheetHeader>
          <div className='p-6'>
            <MeterForm
              onCancel={() => setSheetOpen(false)}
              onCreated={(meter) => {
                setSheetOpen(false);
                const created = meter as Meter;
                setSelectedId(created.id);
                void queryClient.invalidateQueries({ queryKey: meterKeys.all });
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent className='w-full max-w-none gap-0 overflow-y-auto p-0 sm:!max-w-2xl lg:!max-w-4xl xl:!max-w-6xl'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.products.meterDetails')}</SheetTitle>
            <SheetDescription>{detailsMeter?.id}</SheetDescription>
          </SheetHeader>
          {detailsMeter && (
            <MeterDetailsSheet meter={detailsMeter} onClose={() => setDetailsOpen(false)} />
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => !open && setConfirmation(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmation?.action === 'copy'
                ? t('pages.products.confirmCopyTitle')
                : confirmation?.action === 'archive'
                  ? t('pages.products.confirmArchiveTitle')
                  : t('pages.products.confirmRestoreTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation?.action === 'copy'
                ? t('pages.products.confirmCopyDescription', {
                    name: confirmation?.meter.name ?? ''
                  })
                : confirmation?.action === 'archive'
                  ? t('pages.products.confirmArchiveDescription', {
                      name: confirmation?.meter.name ?? ''
                    })
                  : t('pages.products.confirmRestoreDescription', {
                      name: confirmation?.meter.name ?? ''
                    })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmation(null)}>
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!confirmation) return;
                const { action, meter } = confirmation;
                setConfirmation(null);
                if (action === 'copy') await duplicateMeter(meter);
                else await changeArchiveState(meter);
              }}
            >
              {t('pages.products.confirmAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}

function EmptyMeters({ archived, onCreate }: { archived: boolean; onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <div className='flex flex-1 flex-col items-center justify-center text-center'>
      <div className='bg-muted mb-3 rounded-full p-4'>
        <IconGauge className='text-muted-foreground size-5' />
      </div>
      <p className='text-sm font-medium'>
        {archived ? t('pages.products.noArchivedMeters') : t('pages.products.noMetersYet')}
      </p>
      {!archived && (
        <button
          type='button'
          onClick={onCreate}
          className='text-primary mt-1 text-sm hover:underline'
        >
          {t('pages.products.createFirstMeter')}
        </button>
      )}
    </div>
  );
}

function MetersPageSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading meters'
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
        <div className='flex h-12 items-end gap-8 border-b px-6'>
          <Skeleton className='mb-3 h-4 w-16' />
          <Skeleton className='mb-3 h-4 w-14' />
          <Skeleton className='mb-3 h-4 w-20' />
        </div>
        <div className='space-y-6 p-6'>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-5 w-20' />
            <Skeleton className='h-9 w-28 rounded-md' />
          </div>
          <div className='grid gap-5 md:grid-cols-2'>
            <Skeleton className='h-28 rounded-lg' />
            <Skeleton className='h-28 rounded-lg' />
          </div>
          <div className='space-y-4'>
            <Skeleton className='h-5 w-32' />
            <div className='flex h-72 items-end gap-4 rounded-lg border p-6'>
              {Array.from({ length: 12 }, (_, index) => (
                <Skeleton
                  className='min-w-0 flex-1 rounded-t-md rounded-b-none'
                  style={{ height: `${36 + ((index * 17) % 52)}%` }}
                  key={index}
                />
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function NoMeterSelected() {
  const { t } = useI18n();
  return (
    <div className='flex h-full min-h-[560px] flex-col items-center justify-center text-center'>
      <div className='bg-muted mb-4 rounded-full p-5'>
        <IconGauge className='text-muted-foreground size-7' />
      </div>
      <p className='text-sm font-medium'>{t('pages.products.noMeterSelected')}</p>
      <p className='text-muted-foreground mt-1 text-sm'>
        {t('pages.products.selectMeterToViewUsage')}
      </p>
    </div>
  );
}

function MeterDetails({ meter }: { meter: Meter }) {
  const { locale, t } = useI18n();
  const [range, setRange] = useState<DateRange>(getMonthToDateRange());
  const [draftRange, setDraftRange] = useState<DateRange>(range);
  const [rangePreset, setRangePreset] = useState<MeterRangePreset>('thisMonth');
  const [rangePickerOpen, setRangePickerOpen] = useState(false);
  const usageRange = { from: formatDateKey(range.from), to: formatDateKey(range.to) };
  const {
    data: eventsData,
    isLoading: eventsLoading,
    isError: eventsError
  } = useQuery(meterEventsQueryOptions(meter.id));
  const {
    data: customersData,
    isLoading: customersLoading,
    isError: customersError
  } = useQuery(meterCustomersQueryOptions(meter.id));
  const {
    data: usageData,
    isLoading: usageLoading,
    isError: usageError
  } = useQuery(meterUsageQueryOptions(meter.id, usageRange));
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-GB';
  const chartConfig = {
    quantity: { label: t('pages.products.meterQuantity'), color: 'var(--chart-1)' }
  };
  return (
    <Tabs defaultValue='overview' className='h-full'>
      <TabsList variant='line' className='w-full justify-start rounded-none border-b px-4 pt-2'>
        <TabsTrigger value='overview' className='flex-none px-4'>
          {t('pages.products.meterOverviewTab')}
        </TabsTrigger>
        <TabsTrigger value='events' className='flex-none px-4'>
          {t('pages.products.meterEventsTab')}
        </TabsTrigger>
        <TabsTrigger value='customers' className='flex-none px-4'>
          {t('pages.products.meterCustomersTab')}
        </TabsTrigger>
      </TabsList>
      <TabsContent value='overview' className='space-y-5 p-6'>
        <div className='flex items-center justify-between'>
          <h2 className='text-base font-medium'>{t('pages.products.meterActivity')}</h2>
          <MeterRangePicker
            open={rangePickerOpen}
            onOpenChange={setRangePickerOpen}
            preset={rangePreset}
            draftRange={draftRange}
            onPresetChange={(preset, nextRange) => {
              setRangePreset(preset);
              setDraftRange(nextRange);
            }}
            onRangeChange={(nextRange) => {
              setRangePreset('custom');
              setDraftRange(nextRange ?? draftRange);
            }}
            onApply={() => {
              if (draftRange.from && draftRange.to) {
                setRange(draftRange);
                setRangePickerOpen(false);
              }
            }}
            onReset={() => {
              const nextRange = getMonthToDateRange();
              setRangePreset('thisMonth');
              setDraftRange(nextRange);
              setRange(nextRange);
              setRangePickerOpen(false);
            }}
          />
        </div>
        <div className='grid gap-5 md:grid-cols-2'>
          <StatCard
            label={t('pages.products.selectedRange')}
            value={formatQuantity(usageData?.total ?? 0)}
          />
          <StatCard
            label={t('pages.products.allTime')}
            value={formatQuantity(usageData?.allTime ?? 0)}
          />
        </div>
        <div>
          <h2 className='mb-4 text-base font-medium'>{t('pages.products.meterAmounts')}</h2>
          {usageLoading ? (
            <div className='bg-muted h-72 animate-pulse rounded-lg border' />
          ) : usageError ? (
            <p className='text-destructive text-sm'>{t('pages.products.meterUsageLoadError')}</p>
          ) : (
            <ChartContainer config={chartConfig} className='h-72 w-full rounded-lg border p-4'>
              <LineChart data={usageData?.items ?? []} margin={{ left: 8, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray='3 3' />
                <XAxis
                  dataKey='date'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  tickFormatter={(value) =>
                    new Date(`${value}T00:00:00`).toLocaleDateString(dateLocale, {
                      day: 'numeric',
                      month: 'short'
                    })
                  }
                />
                <YAxis tickLine={false} axisLine={false} width={36} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(value) =>
                        new Date(`${value}T00:00:00`).toLocaleDateString(dateLocale)
                      }
                    />
                  }
                />
                <Line
                  type='natural'
                  dataKey='quantity'
                  stroke='var(--color-quantity)'
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
          )}
        </div>
        <p className='text-muted-foreground text-xs'>{meter.description}</p>
      </TabsContent>
      <TabsContent value='events' className='space-y-4 p-6'>
        {eventsLoading ? (
          <MeterEventsSkeleton />
        ) : eventsError ? (
          <p className='text-destructive text-sm'>{t('pages.products.meterEventsLoadError')}</p>
        ) : eventsData?.items.length ? (
          <div className='overflow-x-auto rounded-lg border'>
            <table className='w-full min-w-[720px] text-sm'>
              <thead className='bg-muted'>
                <tr>
                  <th className='p-3 text-left font-medium'>{t('pages.products.eventName')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.eventId')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.customerId')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.timestamp')}</th>
                </tr>
              </thead>
              <tbody>
                {eventsData.items.map((event) => (
                  <tr className='border-t' key={event.eventId}>
                    <td className='p-3 font-medium'>{event.eventName}</td>
                    <td className='max-w-56 truncate p-3 font-mono text-xs' title={event.eventId}>
                      {event.eventId}
                    </td>
                    <td
                      className='max-w-56 truncate p-3 font-mono text-xs'
                      title={event.customerId}
                    >
                      {event.customerId}
                    </td>
                    <td className='whitespace-nowrap p-3 text-sm'>
                      {new Date(event.timestamp).toLocaleString(dateLocale, {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className='text-muted-foreground py-8 text-center text-sm'>
            {t('pages.products.noMeterEvents')}
          </p>
        )}
      </TabsContent>
      <TabsContent value='customers' className='space-y-4 p-6'>
        {customersLoading ? (
          <MeterCustomersSkeleton />
        ) : customersError ? (
          <p className='text-destructive text-sm'>{t('pages.products.meterCustomersLoadError')}</p>
        ) : customersData?.items.length ? (
          <div className='overflow-x-auto rounded-lg border'>
            <table className='w-full min-w-[1180px] text-sm'>
              <thead className='bg-muted'>
                <tr>
                  <th className='p-3 text-left font-medium'>{t('pages.products.customerEmail')}</th>
                  <th className='p-3 text-left font-medium'>
                    {t('pages.products.subscriptionId')}
                  </th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.freeThreshold')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.pricePerUnit')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.lastEvent')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.totalPrice')}</th>
                  <th className='p-3 text-left font-medium'>{t('pages.products.consumedUnits')}</th>
                  <th className='p-3 text-left font-medium'>
                    {t('pages.products.chargeableUnits')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {customersData.items.map((customer) => (
                  <tr
                    className='border-t'
                    key={`${customer.customer_id}-${customer.subscription_id}`}
                  >
                    <td className='p-3'>
                      <div className='font-medium'>{customer.customer_email}</div>
                      <div className='text-muted-foreground font-mono text-xs'>
                        {customer.customer_id}
                      </div>
                    </td>
                    <td className='p-3 font-mono text-xs'>{customer.subscription_id}</td>
                    <td className='whitespace-nowrap p-3'>
                      {customer.free_threshold} {t('localizedMisc.units')}
                    </td>
                    <td className='whitespace-nowrap p-3'>
                      {customer.currency === 'USD' ? '$' : `${customer.currency} `}
                      {customer.price_per_unit}
                    </td>
                    <td className='whitespace-nowrap p-3'>
                      {customer.last_submitted_event_timestamp
                        ? new Date(customer.last_submitted_event_timestamp).toLocaleString(
                            dateLocale,
                            {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            }
                          )
                        : '—'}
                    </td>
                    <td className='whitespace-nowrap p-3'>
                      {customer.currency === 'USD' ? '$' : `${customer.currency} `}
                      {customer.total_price}
                    </td>
                    <td className='whitespace-nowrap p-3'>{customer.consumed_units}</td>
                    <td className='whitespace-nowrap p-3'>{customer.chargeable_units}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className='text-muted-foreground py-8 text-center text-sm'>
            {t('pages.products.noMeterCustomers')}
          </p>
        )}
      </TabsContent>
    </Tabs>
  );
}

type MeterRangePreset =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'monthToDate'
  | 'thisMonth'
  | 'lastMonth'
  | 'yearToDate'
  | 'lastYear'
  | 'allTime'
  | 'custom';

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return startOfDay(next);
}

function formatDateKey(date: Date | undefined) {
  const value = date ?? new Date();
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0')
  ].join('-');
}

function getMonthToDateRange(): DateRange {
  const today = startOfDay(new Date());
  return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: today };
}

function getPresetRange(preset: MeterRangePreset): DateRange {
  const today = startOfDay(new Date());
  const yesterday = addDays(today, -1);
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday':
      return { from: yesterday, to: yesterday };
    case 'last7Days':
      return { from: addDays(today, -6), to: today };
    case 'last30Days':
      return { from: addDays(today, -29), to: today };
    case 'monthToDate':
    case 'thisMonth':
      return getMonthToDateRange();
    case 'lastMonth':
      return {
        from: new Date(today.getFullYear(), today.getMonth() - 1, 1),
        to: new Date(today.getFullYear(), today.getMonth(), 0)
      };
    case 'yearToDate':
      return { from: new Date(today.getFullYear(), 0, 1), to: today };
    case 'lastYear':
      return {
        from: new Date(today.getFullYear() - 1, 0, 1),
        to: new Date(today.getFullYear() - 1, 11, 31)
      };
    case 'allTime':
      return { from: new Date(2000, 0, 1), to: today };
    default:
      return getMonthToDateRange();
  }
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(value);
}

function MeterRangePicker({
  open,
  onOpenChange,
  preset,
  draftRange,
  onPresetChange,
  onRangeChange,
  onApply,
  onReset
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset: MeterRangePreset;
  draftRange: DateRange;
  onPresetChange: (preset: MeterRangePreset, range: DateRange) => void;
  onRangeChange: (range: DateRange | undefined) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  const { locale, t } = useI18n();
  const presets: Array<[MeterRangePreset, string]> = [
    ['today', t('pages.products.meterToday')],
    ['yesterday', t('pages.products.meterYesterday')],
    ['last7Days', t('pages.products.meterLast7Days')],
    ['last30Days', t('pages.products.meterLast30Days')],
    ['monthToDate', t('pages.products.meterMonthToDate')],
    ['lastMonth', t('pages.products.meterLastMonth')],
    ['yearToDate', t('pages.products.meterYearToDate')],
    ['lastYear', t('pages.products.meterLastYear')],
    ['allTime', t('pages.products.allTime')],
    ['custom', t('pages.products.meterCustomRange')]
  ];
  const label = presets.find(([key]) => key === preset)?.[1] ?? t('pages.products.thisMonth');
  const today = startOfDay(new Date());
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button variant='secondary' size='sm'>
            <IconCalendar /> {label}
          </Button>
        }
      />
      <PopoverContent className='w-auto p-0' align='end'>
        <div className='flex'>
          <div className='flex w-40 flex-col border-r p-2'>
            {presets.map(([key, presetLabel]) => (
              <Button
                key={key}
                variant={preset === key ? 'secondary' : 'ghost'}
                className='justify-start'
                onClick={() =>
                  onPresetChange(key, key === 'custom' ? draftRange : getPresetRange(key))
                }
              >
                {presetLabel}
              </Button>
            ))}
          </div>
          <Calendar
            mode='range'
            selected={draftRange}
            onSelect={onRangeChange}
            numberOfMonths={2}
            disabled={{ after: today }}
            locale={locale === 'tr' ? turkishDateLocale : undefined}
            autoFocus
          />
        </div>
        <div className='flex justify-end gap-2 border-t p-3'>
          <Button variant='ghost' onClick={onReset}>
            {t('pages.products.reset')}
          </Button>
          <Button onClick={onApply} disabled={!draftRange.from || !draftRange.to}>
            {t('pages.products.meterApply')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MeterEventsSkeleton() {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <div className='bg-muted grid grid-cols-4 gap-4 p-3'>
        {[0, 1, 2, 3].map((item) => (
          <div className='bg-background/70 h-4 animate-pulse rounded' key={item} />
        ))}
      </div>
      <div className='divide-y'>
        {Array.from({ length: 8 }, (_, index) => (
          <div className='grid grid-cols-4 gap-4 p-3' key={index}>
            {[0, 1, 2, 3].map((item) => (
              <div className='bg-muted h-5 animate-pulse rounded' key={item} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MeterCustomersSkeleton() {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <div className='bg-muted grid grid-cols-8 gap-4 p-3'>
        {Array.from({ length: 8 }, (_, item) => (
          <div className='bg-background/70 h-4 animate-pulse rounded' key={item} />
        ))}
      </div>
      <div className='divide-y'>
        {Array.from({ length: 6 }, (_, index) => (
          <div className='grid grid-cols-8 gap-4 p-4' key={index}>
            {Array.from({ length: 8 }, (_, item) => (
              <div className='bg-muted h-5 animate-pulse rounded' key={item} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MeterDetailsSheet({ meter, onClose }: { meter: Meter; onClose: () => void }) {
  const { t } = useI18n();
  const filterEnabled = Boolean(meter.filter_enabled || meter.filter);
  return (
    <div className='space-y-7 overflow-y-auto p-6'>
      <ReadOnlyMeterField
        label={t('pages.products.meterName')}
        hint={t('pages.products.meterNameHint')}
        value={meter.name}
        required
      />
      <ReadOnlyMeterField
        label={t('pages.products.meterDescription')}
        hint={t('pages.products.meterDescriptionHint')}
        value={meter.description || '-'}
      />
      <ReadOnlyMeterField
        label={t('pages.products.eventName')}
        hint={t('pages.products.eventNameHint')}
        value={meter.event_name}
        required
      />
      <ReadOnlyMeterField
        label={t('pages.products.aggregationType')}
        hint={t('pages.products.aggregationTypeHint')}
        value={t(`pages.products.${meter.aggregation.type}`)}
        required
      />
      <ReadOnlyMeterField
        label={t('pages.products.measurementUnit')}
        hint={t('pages.products.measurementUnitHint')}
        value={meter.measurement_unit}
        required
      />
      <div className='space-y-3 border-t pt-5'>
        <div className='flex items-center justify-between gap-4'>
          <div>
            <p className='text-sm font-medium'>{t('pages.products.enableEventFiltering')}</p>
            <p className='text-muted-foreground text-xs'>
              {t('pages.products.enableEventFilteringHint')}
            </p>
          </div>
          <Switch checked={filterEnabled} disabled />
        </div>
        {filterEnabled && meter.filter && <ReadOnlyMeterFilter filter={meter.filter} />}
      </div>
      <div className='flex gap-2'>
        <Button variant='outline' onClick={onClose}>
          {t('common.close')}
        </Button>
      </div>
    </div>
  );
}

function ReadOnlyMeterField({
  label,
  hint,
  value,
  required
}: {
  label: string;
  hint: string;
  value: string;
  required?: boolean;
}) {
  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>
        {label}
        {required && <span className='text-destructive ml-1'>*</span>}
      </label>
      <p className='text-muted-foreground text-xs'>{hint}</p>
      <Input value={value} readOnly tabIndex={-1} className='bg-background' />
    </div>
  );
}

function ReadOnlyMeterFilter({ filter }: { filter: NonNullable<Meter['filter']> }) {
  const { t } = useI18n();
  return (
    <div className='space-y-3 rounded-lg border p-3'>
      {filter.groups.map((group, groupIndex) => (
        <div key={groupIndex} className='space-y-3 rounded-lg border p-3'>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            {t('pages.products.group')} {groupIndex + 1}
          </p>
          {group.clauses.map((clause, clauseIndex) => (
            <div className='grid gap-2 md:grid-cols-4' key={clauseIndex}>
              <Input readOnly tabIndex={-1} value={clause.key} />
              <Input
                readOnly
                tabIndex={-1}
                value={t(`pages.products.${operatorTranslationKey(clause.operator)}`)}
              />
              <Input readOnly tabIndex={-1} value={clause.value_type} />
              <Input readOnly tabIndex={-1} value={String(clause.value)} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function operatorTranslationKey(operator: string) {
  const keys: Record<string, string> = {
    equals: 'equals',
    not_equals: 'notEquals',
    greater_than: 'greaterThan',
    greater_than_or_equals: 'greaterThanOrEquals',
    less_than: 'lessThan',
    less_than_or_equals: 'lessThanOrEquals',
    contains: 'contains',
    does_not_contain: 'doesNotContain'
  };
  return keys[operator] ?? operator;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className='text-muted-foreground text-xs'>{label}</p>
      <p className='mt-1 text-sm'>{value}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border p-5'>
      <p className='text-muted-foreground'>{label}</p>
      <p className='mt-5 text-3xl'>{value}</p>
    </div>
  );
}
