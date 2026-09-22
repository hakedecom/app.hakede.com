'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { IconAdjustmentsHorizontal, IconCalendar, IconGauge, IconPlus } from '@tabler/icons-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { archiveMeter, createMeter, unarchiveMeter } from '../api/service';
import { metersQueryOptions, meterKeys } from '../api/queries';
import type { Meter } from '../api/types';
import MeterForm from './meter-form';

export default function MetersPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsMeter, setDetailsMeter] = useState<Meter | null>(null);
  const [confirmation, setConfirmation] = useState<{
    action: 'copy' | 'archive' | 'restore';
    meter: Meter;
  } | null>(null);
  const { data, isLoading, isError } = useQuery(metersQueryOptions(view));
  const meters = data?.items ?? [];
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
            {isLoading ? (
              <div className='space-y-3'>
                <div className='bg-muted h-20 animate-pulse rounded-lg' />
                <div className='bg-muted h-20 animate-pulse rounded-lg' />
              </div>
            ) : isError ? (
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
                              setEditing(true);
                              setDetailsOpen(true);
                            }}
                          >
                            {t('pages.products.editMeter')}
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
                      {meter.measurement_unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className='min-h-[560px] overflow-hidden py-0'>
          {selected ? <MeterDetails meter={selected} /> : <NoMeterSelected />}
        </Card>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:!max-w-xl'>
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
        <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:!max-w-xl'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>{t('pages.products.editMeter')}</SheetTitle>
            <SheetDescription>{detailsMeter?.id}</SheetDescription>
          </SheetHeader>
          {detailsMeter &&
            (editing ? (
              <div className='p-6'>
                <MeterForm
                  key={detailsMeter.id}
                  initialMeter={detailsMeter}
                  hidePayloadExample
                  onCancel={() => setEditing(false)}
                  onCreated={async () => {
                    setDetailsOpen(false);
                    setEditing(false);
                    await queryClient.invalidateQueries({ queryKey: meterKeys.all });
                  }}
                />
              </div>
            ) : (
              <MeterDetailsSheet
                meter={detailsMeter}
                onEdit={() => setEditing(true)}
                onClose={() => setDetailsOpen(false)}
              />
            ))}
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
  const { t } = useI18n();
  return (
    <Tabs defaultValue='overview' className='h-full'>
      <TabsList variant='line' className='w-full justify-start rounded-none border-b px-4 pt-2'>
        <TabsTrigger value='overview' className='flex-none px-4'>
          Overview
        </TabsTrigger>
        <TabsTrigger value='events' className='flex-none px-4'>
          Events
        </TabsTrigger>
        <TabsTrigger value='customers' className='flex-none px-4'>
          Customers
        </TabsTrigger>
      </TabsList>
      <TabsContent value='overview' className='space-y-5 p-6'>
        <div className='flex items-center justify-between'>
          <h2 className='text-base font-medium'>{t('pages.products.meterActivity')}</h2>
          <Button variant='secondary' size='sm'>
            <IconCalendar /> {t('pages.products.thisMonth')}
          </Button>
        </div>
        <div className='grid gap-5 md:grid-cols-2'>
          <StatCard label={t('pages.products.currentMonth')} value='0' />
          <StatCard label={t('pages.products.allTime')} value='0' />
        </div>
        <div>
          <h2 className='mb-4 text-base font-medium'>{t('pages.products.meterAmounts')}</h2>
          <div className='relative h-72 rounded-lg border p-6'>
            <div className='flex h-full flex-col justify-between text-xs text-muted-foreground'>
              {[4, 3, 2, 1, 0].map((value) => (
                <div key={value} className='border-b pb-1'>
                  {value}
                </div>
              ))}
            </div>
            <div className='absolute inset-x-10 bottom-9 h-px bg-primary' />
            <div className='absolute inset-x-10 bottom-2 flex justify-between text-xs text-muted-foreground'>
              {[
                '21 Eyl',
                '22 Eyl',
                '23 Eyl',
                '24 Eyl',
                '25 Eyl',
                '26 Eyl',
                '27 Eyl',
                '28 Eyl',
                '29 Eyl',
                '30 Eyl'
              ].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
          </div>
        </div>
        <p className='text-muted-foreground text-xs'>{meter.description}</p>
      </TabsContent>
      <TabsContent value='events' className='p-6' />
      <TabsContent value='customers' className='p-6' />
    </Tabs>
  );
}

function MeterDetailsSheet({
  meter,
  onEdit,
  onClose
}: {
  meter: Meter;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className='space-y-5 p-6'>
      <div className='grid gap-4'>
        <Detail label={t('pages.products.meterName')} value={meter.name} />
        <Detail label={t('pages.products.meterDescription')} value={meter.description || '-'} />
        <Detail label={t('pages.products.eventName')} value={meter.event_name} />
        <Detail label={t('pages.products.aggregationType')} value={meter.aggregation.type} />
        <Detail label={t('pages.products.measurementUnit')} value={meter.measurement_unit} />
        <Detail label={t('pages.products.meterId')} value={meter.id} />
      </div>
      <div className='flex gap-2'>
        <Button onClick={onEdit}>{t('common.edit')}</Button>
        <Button variant='outline' onClick={onClose}>
          {t('common.close')}
        </Button>
      </div>
    </div>
  );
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
