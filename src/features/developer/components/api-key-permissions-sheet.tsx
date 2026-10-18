'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/provider';
import type { APIKeyPermission, APIKeyPermissions } from '../api-keys';

type SheetMode = 'create' | 'preview' | 'edit';

type PermissionResource = {
  id: string;
  write: boolean;
};

type PermissionGroup = { name: string; resources: PermissionResource[] };

function selectedPermission(
  resources: PermissionResource[],
  permissions: APIKeyPermissions
): APIKeyPermission | null {
  if (resources.every((resource) => (permissions[resource.id] ?? 'none') === 'none')) return 'none';
  if (resources.every((resource) => permissions[resource.id] === 'read')) return 'read';
  const writable = resources.filter((resource) => resource.write);
  if (writable.length > 0 && writable.every((resource) => permissions[resource.id] === 'write')) {
    return 'write';
  }
  return null;
}

export const API_KEY_PERMISSION_GROUPS: PermissionGroup[] = [
  {
    name: 'Transactions & Payouts',
    resources: [
      { id: 'payments', write: true },
      { id: 'refunds', write: true },
      {
        id: 'disputes',
        write: true
      },
      { id: 'payouts', write: false },
      { id: 'balances', write: false }
    ]
  },
  {
    name: 'Catalog & Billing',
    resources: [
      {
        id: 'subscriptions',
        write: true
      },
      {
        id: 'products',
        write: true
      },
      {
        id: 'discounts',
        write: true
      },
      {
        id: 'license_keys',
        write: true
      }
    ]
  },
  {
    name: 'Customers & Checkout',
    resources: [
      {
        id: 'customers',
        write: true
      },
      {
        id: 'checkout_sessions',
        write: true
      }
    ]
  },
  {
    name: 'Developer',
    resources: [
      {
        id: 'webhooks',
        write: true
      },
      { id: 'events', write: true },
      { id: 'meters', write: true },
      {
        id: 'entitlements',
        write: true
      },
      {
        id: 'credits',
        write: true
      },
      {
        id: 'moderation',
        write: true
      }
    ]
  },
  {
    name: 'Brands',
    resources: [{ id: 'brands', write: true }]
  }
];

export function emptyAPIKeyPermissions(): APIKeyPermissions {
  return Object.fromEntries(
    API_KEY_PERMISSION_GROUPS.flatMap((group) => group.resources).map((resource) => [
      resource.id,
      'none'
    ])
  ) as APIKeyPermissions;
}

export function permissionSummary(
  permissions: APIKeyPermissions,
  t: (key: string, values?: Record<string, string | number>) => string
): string {
  const granted = Object.values(permissions).filter((value) => value !== 'none').length;
  const total = API_KEY_PERMISSION_GROUPS.flatMap((group) => group.resources).length;
  if (granted === total) return t('apiPermissions.fullAccess');
  return t(granted === 1 ? 'apiPermissions.resourceOne' : 'apiPermissions.resourceCount', {
    count: granted
  });
}

interface APIKeyPermissionsSheetProps {
  open: boolean;
  mode: SheetMode;
  name?: string;
  permissions?: APIKeyPermissions;
  pending?: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate?: (name: string, permissions: APIKeyPermissions) => void;
  onSave?: (permissions: APIKeyPermissions) => void;
  onEdit?: () => void;
}

function PermissionControl({
  value,
  write,
  disabled,
  onChange
}: {
  value: APIKeyPermission | null;
  write: boolean;
  disabled: boolean;
  onChange: (value: APIKeyPermission) => void;
}) {
  const { t } = useI18n();
  const choices: APIKeyPermission[] = write ? ['none', 'read', 'write'] : ['none', 'read'];
  return (
    <div className='flex rounded-md border bg-muted/35 p-0.5'>
      {choices.map((choice) => (
        <button
          key={choice}
          type='button'
          disabled={disabled}
          aria-pressed={value === choice}
          onClick={() => onChange(choice)}
          className={cn(
            'min-w-12 rounded px-2 py-1 text-xs capitalize transition-colors',
            value === choice
              ? disabled
                ? 'bg-muted-foreground text-background'
                : 'bg-foreground text-background'
              : 'text-muted-foreground hover:text-foreground',
            disabled && 'cursor-default'
          )}
        >
          {t(`apiPermissions.levels.${choice}`)}
        </button>
      ))}
    </div>
  );
}

function APIKeyPermissionsPreview({
  open,
  name,
  permissions,
  onOpenChange,
  onEdit
}: {
  open: boolean;
  name: string;
  permissions: APIKeyPermissions;
  onOpenChange: (open: boolean) => void;
  onEdit?: () => void;
}) {
  const { t } = useI18n();
  const resources = API_KEY_PERMISSION_GROUPS.flatMap((group) => group.resources);
  const granted = resources.filter(
    (resource) => (permissions[resource.id] ?? 'none') !== 'none'
  ).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full gap-0 overflow-hidden p-0 sm:!max-w-lg'>
        <div className='border-b px-6 py-5 pr-14'>
          <SheetTitle>{t('apiPermissions.previewTitle')}</SheetTitle>
        </div>
        <div className='min-h-0 flex-1 overflow-y-auto px-6 py-6'>
          <div className='mb-6 space-y-3'>
            <div className='bg-muted flex size-10 items-center justify-center rounded-lg border'>
              <Icons.key className='size-5' aria-hidden='true' />
            </div>
            <div>
              <p className='break-all text-base font-semibold'>{name}</p>
              <SheetDescription>
                {t('apiPermissions.restrictedAccess', {
                  count: granted,
                  total: resources.length
                })}
              </SheetDescription>
            </div>
          </div>
          <div className='space-y-5'>
            {API_KEY_PERMISSION_GROUPS.map((group, groupIndex) => {
              const grantedResources = group.resources.filter(
                (resource) => (permissions[resource.id] ?? 'none') !== 'none'
              );
              return (
                <Collapsible
                  key={group.name}
                  defaultOpen
                  className='overflow-hidden rounded-xl border'
                >
                  <CollapsibleTrigger className='group bg-muted/35 flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold'>
                    <span>
                      {t(`apiPermissions.groups.${groupIndex}`)}{' '}
                      <span className='text-muted-foreground font-normal'>
                        ({grantedResources.length}/{group.resources.length})
                      </span>
                    </span>
                    <span className='text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border'>
                      <Icons.chevronDown
                        className='size-4 transition-transform group-data-[panel-open]:rotate-180'
                        aria-hidden='true'
                      />
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {group.resources.map((resource) => (
                      <div
                        key={resource.id}
                        className='flex items-center justify-between gap-3 border-t px-4 py-3'
                      >
                        <div className='min-w-0'>
                          <p className='text-sm font-medium'>
                            {t(`apiPermissions.resources.${resource.id}.name`)}
                          </p>
                          <p className='text-muted-foreground text-sm'>
                            {t(`apiPermissions.resources.${resource.id}.description`)}
                          </p>
                        </div>
                        <PermissionControl
                          value={permissions[resource.id] ?? 'none'}
                          write={resource.write}
                          disabled
                          onChange={() => {}}
                        />
                      </div>
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        </div>
        <div className='grid grid-cols-2 gap-3 border-t px-6 py-4'>
          <Button variant='secondary' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={onEdit}>{t('apiPermissions.editTitle')}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function APIKeyPermissionsSheet({
  open,
  mode,
  name: initialName = '',
  permissions: initialPermissions,
  pending = false,
  onOpenChange,
  onCreate,
  onSave,
  onEdit
}: APIKeyPermissionsSheetProps) {
  const { t } = useI18n();
  const [name, setName] = useState(initialName);
  const [permissions, setPermissions] = useState<APIKeyPermissions>(
    initialPermissions ?? emptyAPIKeyPermissions()
  );
  const [openGroups, setOpenGroups] = useState<string[]>(() =>
    API_KEY_PERMISSION_GROUPS.map((group) => group.name)
  );
  const readOnly = mode === 'preview';
  useEffect(() => {
    if (open) setOpenGroups(API_KEY_PERMISSION_GROUPS.map((group) => group.name));
  }, [open]);
  useEffect(() => {
    if (open) {
      setName(initialName);
      setPermissions(initialPermissions ?? emptyAPIKeyPermissions());
    }
  }, [initialName, initialPermissions, open]);
  const granted = useMemo(
    () => Object.values(permissions).filter((value) => value !== 'none').length,
    [permissions]
  );
  const setPermission = (id: string, value: APIKeyPermission) =>
    setPermissions((current) => ({ ...current, [id]: value }));
  const setGroup = (group: PermissionGroup, value: APIKeyPermission) =>
    setPermissions((current) => ({
      ...current,
      ...Object.fromEntries(
        group.resources
          .filter((resource) => value !== 'write' || resource.write)
          .map((resource) => [resource.id, value])
      )
    }));
  const setAll = (value: APIKeyPermission) =>
    setPermissions(
      (current) =>
        Object.fromEntries(
          API_KEY_PERMISSION_GROUPS.flatMap((group) => group.resources).map((resource) => [
            resource.id,
            value === 'write' && !resource.write ? (current[resource.id] ?? 'none') : value
          ])
        ) as APIKeyPermissions
    );

  if (readOnly) {
    return (
      <APIKeyPermissionsPreview
        open={open}
        name={name}
        permissions={permissions}
        onOpenChange={onOpenChange}
        onEdit={onEdit}
      />
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full gap-0 overflow-hidden p-0 sm:!max-w-xl'>
        <SheetHeader className='border-b px-6 py-5 pr-14'>
          <SheetTitle>
            {mode === 'create'
              ? t('apiPermissions.createTitle')
              : mode === 'edit'
                ? t('apiPermissions.editTitle')
                : t('apiPermissions.previewTitle')}
          </SheetTitle>
          <SheetDescription>
            {mode === 'create'
              ? t('apiPermissions.createDescription')
              : `${name} · ${permissionSummary(permissions, t)}`}
          </SheetDescription>
        </SheetHeader>
        <div className='flex-1 overflow-y-auto px-6 py-5'>
          {mode === 'create' && (
            <label className='mb-6 grid gap-2 text-sm font-medium'>
              {t('apiPermissions.keyName')}{' '}
              <input
                aria-label={t('apiPermissions.keyName')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className='h-10 rounded-md border bg-background px-3 text-sm outline-none ring-ring focus:ring-2'
                placeholder={t('apiPermissions.keyPlaceholder')}
              />
            </label>
          )}
          <div className='mb-5 rounded-xl border p-4'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <p className='text-sm font-medium'>{t('apiPermissions.selectAll')}</p>
                <p className='text-xs text-muted-foreground'>
                  {t('apiPermissions.accessGiven', { count: granted, total: 18 })}
                </p>
              </div>
              {!readOnly && (
                <PermissionControl
                  value={selectedPermission(
                    API_KEY_PERMISSION_GROUPS.flatMap((group) => group.resources),
                    permissions
                  )}
                  write
                  disabled={false}
                  onChange={setAll}
                />
              )}
            </div>
          </div>
          <div className='space-y-5'>
            {API_KEY_PERMISSION_GROUPS.map((group, groupIndex) => {
              const groupGranted = group.resources.filter(
                (resource) => permissions[resource.id] !== 'none'
              ).length;
              return (
                <Collapsible
                  key={group.name}
                  open={openGroups.includes(group.name)}
                  onOpenChange={(isOpen) =>
                    setOpenGroups((current) =>
                      isOpen
                        ? [...current, group.name]
                        : current.filter((name) => name !== group.name)
                    )
                  }
                  className='overflow-hidden rounded-xl border'
                >
                  <div className='flex flex-wrap items-center justify-between gap-3 bg-muted/35 px-4 py-3'>
                    <p className='min-w-0 flex-1 text-sm font-semibold'>
                      {t(`apiPermissions.groups.${groupIndex}`)}{' '}
                      <span className='font-normal text-muted-foreground'>
                        ({groupGranted}/{group.resources.length})
                      </span>
                    </p>
                    {!readOnly && (
                      <div className='flex items-center gap-3'>
                        <span className='text-xs text-muted-foreground'>
                          {t('apiPermissions.setAll')}
                        </span>
                        <PermissionControl
                          value={selectedPermission(group.resources, permissions)}
                          write={group.resources.some((item) => item.write)}
                          disabled={false}
                          onChange={(value) => setGroup(group, value)}
                        />
                      </div>
                    )}
                    <CollapsibleTrigger
                      aria-label={t(`apiPermissions.groups.${groupIndex}`)}
                      className='text-muted-foreground hover:text-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border'
                    >
                      <Icons.chevronDown
                        className={cn(
                          'size-4 transition-transform',
                          openGroups.includes(group.name) && 'rotate-180'
                        )}
                        aria-hidden='true'
                      />
                    </CollapsibleTrigger>
                  </div>
                  <CollapsibleContent>
                    {group.resources.map((resource) => (
                      <div
                        key={resource.id}
                        className='flex items-center justify-between gap-3 border-t px-4 py-3'
                      >
                        <div>
                          <p className='text-sm font-medium'>
                            {t(`apiPermissions.resources.${resource.id}.name`)}
                          </p>
                          <p className='text-sm text-muted-foreground'>
                            {t(`apiPermissions.resources.${resource.id}.description`)}
                          </p>
                        </div>
                        <PermissionControl
                          value={permissions[resource.id] ?? 'none'}
                          write={resource.write}
                          disabled={readOnly}
                          onChange={(value) => setPermission(resource.id, value)}
                        />
                      </div>
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        </div>
        <SheetFooter className='border-t px-6 py-4'>
          <div className='grid w-full grid-cols-2 gap-3'>
            {readOnly ? (
              <>
                <Button variant='secondary' onClick={() => onOpenChange(false)}>
                  {t('common.close')}
                </Button>
                <Button onClick={onEdit}>{t('apiPermissions.editTitle')}</Button>
              </>
            ) : (
              <>
                <Button variant='secondary' disabled={pending} onClick={() => onOpenChange(false)}>
                  {t('common.cancel')}
                </Button>
                <Button
                  disabled={pending || (mode === 'create' && !name.trim())}
                  onClick={() =>
                    mode === 'create' ? onCreate?.(name.trim(), permissions) : onSave?.(permissions)
                  }
                >
                  {mode === 'create'
                    ? t('apiPermissions.createKey')
                    : t('apiPermissions.savePermissions')}
                </Button>
              </>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
