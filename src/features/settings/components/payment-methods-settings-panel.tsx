'use client';

import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { updateBusinessPaymentMethod } from '@/features/settings/business-settings';
import {
  canActivatePaymentMethod,
  isPaymentMethodEnabled,
  PAYMENT_METHOD_LOGOS,
  PAYMENT_METHODS,
  type PaymentMethodId,
  type PaymentMethodType
} from '@/features/settings/payment-methods';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const METHOD_TYPES: PaymentMethodType[] = [
  'card',
  'wallet',
  'bankTransfer',
  'bankDebit',
  'bnpl',
  'crypto'
];
const METHOD_STATUSES = ['enabled', 'disabled'] as const;
type PaymentMethodStatus = (typeof METHOD_STATUSES)[number];

export function PaymentMethodsSettingsPanel({
  initialMethods,
  canManage
}: {
  initialMethods: Record<string, boolean>;
  canManage: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [methods, setMethods] = useState(initialMethods);
  const [query, setQuery] = useState('');
  const [statuses, setStatuses] = useState<PaymentMethodStatus[]>([]);
  const [types, setTypes] = useState<PaymentMethodType[]>([]);
  const [pendingMethods, setPendingMethods] = useState<Set<PaymentMethodId>>(() => new Set());

  useEffect(() => setMethods(initialMethods), [initialMethods]);

  const visibleMethods = PAYMENT_METHODS.filter((method) => {
    const enabled = isPaymentMethodEnabled(method.id, methods);
    const regions = method.regions
      .map((region) => t(`settings.paymentMethods.regions.${region}`))
      .join(' ');
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const matchesQuery =
      !normalizedQuery ||
      method.name.toLocaleLowerCase().includes(normalizedQuery) ||
      regions.toLocaleLowerCase().includes(normalizedQuery);
    const status = enabled ? 'enabled' : 'disabled';
    return (
      matchesQuery &&
      (statuses.length === 0 || statuses.includes(status)) &&
      (types.length === 0 || types.includes(method.type))
    );
  });

  function toggleType(type: PaymentMethodType) {
    setTypes((current) =>
      current.includes(type) ? current.filter((item) => item !== type) : [...current, type]
    );
  }

  function toggleStatus(status: PaymentMethodStatus) {
    setStatuses((current) =>
      current.includes(status) ? current.filter((item) => item !== status) : [...current, status]
    );
  }

  async function updateMethod(methodId: PaymentMethodId, enabled: boolean) {
    setPendingMethods((current) => new Set(current).add(methodId));
    try {
      const result = await updateBusinessPaymentMethod({ methodId, enabled });
      if (!result.ok) {
        toast.error(
          canManage ? t('settings.business.saveFailed') : t('settings.business.noPermission')
        );
        return;
      }

      setMethods((current) => ({ ...current, [methodId]: enabled }));
      toast.success(t('settings.business.saved'));
      router.refresh();
    } catch {
      toast.error(t('settings.business.saveFailed'));
    } finally {
      setPendingMethods((current) => {
        const next = new Set(current);
        next.delete(methodId);
        return next;
      });
    }
  }

  return (
    <div className='space-y-5'>
      <Card className='border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card'>
        <CardHeader>
          <CardTitle>{t('settings.paymentMethods.title')}</CardTitle>
          <CardDescription>{t('settings.paymentMethods.description')}</CardDescription>
        </CardHeader>
      </Card>

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end'>
        <div className='relative w-full sm:max-w-xs'>
          <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2' />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className='pl-9'
            placeholder={t('settings.paymentMethods.search')}
          />
        </div>
        <Popover>
          <PopoverTrigger render={<Button variant='outline' />}>
            <Icons.adjustments />
            {t('settings.paymentMethods.filters')}
          </PopoverTrigger>
          <PopoverContent align='end' className='w-60 space-y-4 p-3'>
            <div>
              <p className='text-muted-foreground mb-2 text-xs font-medium'>
                {t('settings.paymentMethods.status')}
              </p>
              <div className='space-y-1'>
                {METHOD_STATUSES.map((status) => (
                  <button
                    type='button'
                    key={status}
                    onClick={() => toggleStatus(status)}
                    className='hover:bg-muted flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm'
                  >
                    {t(`settings.paymentMethods.${status}`)}
                    {statuses.includes(status) && <Icons.check className='text-primary size-4' />}
                  </button>
                ))}
              </div>
            </div>
            <div className='border-t pt-3'>
              <p className='text-muted-foreground mb-2 text-xs font-medium'>
                {t('settings.paymentMethods.type')}
              </p>
              <div className='space-y-1'>
                {METHOD_TYPES.map((type) => (
                  <button
                    type='button'
                    key={type}
                    onClick={() => toggleType(type)}
                    className='hover:bg-muted flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm'
                  >
                    {t(`settings.paymentMethods.types.${type}`)}
                    {types.includes(type) && <Icons.check className='text-primary size-4' />}
                  </button>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <Card className='overflow-hidden py-0'>
        <CardContent className='p-0'>
          <Table>
            <TableHeader className='bg-muted/45'>
              <TableRow>
                <TableHead>{t('settings.paymentMethods.method')}</TableHead>
                <TableHead>{t('settings.paymentMethods.status')}</TableHead>
                <TableHead>{t('settings.paymentMethods.type')}</TableHead>
                <TableHead>{t('settings.paymentMethods.popularIn')}</TableHead>
                <TableHead className='w-16' aria-label={t('settings.paymentMethods.status')} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleMethods.map((method) => {
                const enabled = isPaymentMethodEnabled(method.id, methods);
                const logo = PAYMENT_METHOD_LOGOS[method.id];
                const canActivate = canActivatePaymentMethod(method.id);
                const regions = method.regions
                  .map((region) => t(`settings.paymentMethods.regions.${region}`))
                  .join(', ');
                return (
                  <TableRow key={method.id}>
                    <TableCell className='font-medium'>
                      <div className='flex items-center gap-2.5'>
                        <span
                          className={cn(
                            'bg-muted flex size-7 items-center justify-center overflow-hidden rounded-md p-1',
                            !canActivate && 'opacity-35 grayscale'
                          )}
                        >
                          {logo ? (
                            <Image
                              src={logo}
                              alt=''
                              width={31}
                              height={21}
                              loading='lazy'
                              className='size-5 object-contain'
                            />
                          ) : (
                            <span aria-hidden='true' className='text-[10px] font-semibold'>
                              {method.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <span className={cn(!canActivate && 'text-foreground/35 font-normal')}>
                          {method.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant='outline'
                        className={
                          !canActivate
                            ? 'border-border/60 bg-muted/55 text-foreground/35'
                            : enabled
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700'
                              : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-400'
                        }
                      >
                        {!canActivate
                          ? t('settings.paymentMethods.unavailable')
                          : enabled
                            ? t('settings.paymentMethods.enabled')
                            : t('settings.paymentMethods.disabled')}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={cn('text-muted-foreground', !canActivate && 'text-foreground/35')}
                    >
                      {t(`settings.paymentMethods.types.${method.type}`)}
                    </TableCell>
                    <TableCell
                      className={cn('text-muted-foreground', !canActivate && 'text-foreground/35')}
                    >
                      {regions}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={enabled}
                        disabled={!canManage || pendingMethods.has(method.id) || !canActivate}
                        onCheckedChange={(value) => updateMethod(method.id, value)}
                        aria-label={t('settings.paymentMethods.toggle', { method: method.name })}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
              {visibleMethods.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className='text-muted-foreground h-28 text-center'>
                    {t('settings.paymentMethods.empty')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
