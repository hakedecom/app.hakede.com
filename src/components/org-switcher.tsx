'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useClerk, useOrganization } from '@clerk/nextjs';
import { Icons } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';
import { useI18n } from '@/i18n/provider';
import { AddBusinessOrBrandSheet } from '@/features/settings/components/add-business-or-brand-sheet';
import {
  ORGANIZATION_SWITCH_REQUEST,
  type OrganizationSwitchRequestDetail
} from '@/features/auth/client/organization-switch';

type SwitchOverlayState = 'hidden' | 'entering' | 'visible' | 'leaving';

function waitForTransition(duration: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, duration));
}

function waitForNextPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

export interface OrgSwitcherMembership {
  id: string;
  role: string | null;
  organization: {
    id: string;
    name: string;
    imageUrl: string | null;
    hasImage: boolean;
  };
}

interface OrgSwitcherProps {
  memberships: OrgSwitcherMembership[];
  currentOrgId: string | null;
}

export function OrgSwitcher({ memberships, currentOrgId }: OrgSwitcherProps) {
  const { isMobile, state } = useSidebar();
  const router = useRouter();
  const clerk = useClerk();
  const { organization } = useOrganization();
  const { t } = useI18n();
  const [isRefreshPending, startRefreshTransition] = useTransition();
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchOverlayState, setSwitchOverlayState] = useState<SwitchOverlayState>('hidden');
  const [switchingOrganizationId, setSwitchingOrganizationId] = useState<string | null>(null);
  const [switchingOrganizationName, setSwitchingOrganizationName] = useState('');
  const [hasRequestedRefresh, setHasRequestedRefresh] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const effectiveMemberships = memberships;

  const handleOrganizationSwitch = useCallback(
    async (organizationId: string, organizationName?: string) => {
      if (organizationId === currentOrgId || isSwitching) return false;

      try {
        setIsSwitching(true);
        setSwitchingOrganizationId(organizationId);
        setSwitchingOrganizationName(
          organizationName ??
            effectiveMemberships.find((membership) => membership.organization.id === organizationId)
              ?.organization.name ??
            ''
        );
        setHasRequestedRefresh(false);
        setSwitchOverlayState('entering');
        await waitForNextPaint();
        setSwitchOverlayState('visible');
        await waitForTransition(350);
        await clerk.client?.reload();
        await clerk.session?.reload();
        await clerk.setActive({ organization: organizationId });
        return true;
      } catch (error) {
        console.error('Failed to switch organization:', error);
        setSwitchingOrganizationId(null);
        setSwitchOverlayState('leaving');
        return false;
      }
    },
    [clerk, currentOrgId, effectiveMemberships, isSwitching]
  );

  useEffect(() => {
    const handleSwitchRequest = (event: Event) => {
      const detail = (event as CustomEvent<OrganizationSwitchRequestDetail>).detail;
      detail.handled = true;
      void handleOrganizationSwitch(detail.organizationId, detail.organizationName).then(
        (switched) => {
          if (switched) detail.resolve();
          else detail.reject(new Error('ORGANIZATION_SWITCH_FAILED'));
        }
      );
    };

    window.addEventListener(ORGANIZATION_SWITCH_REQUEST, handleSwitchRequest);
    return () => window.removeEventListener(ORGANIZATION_SWITCH_REQUEST, handleSwitchRequest);
  }, [handleOrganizationSwitch]);

  useEffect(() => {
    if (
      !switchingOrganizationId ||
      (currentOrgId !== switchingOrganizationId && organization?.id !== switchingOrganizationId) ||
      isRefreshPending ||
      !hasRequestedRefresh ||
      switchOverlayState !== 'visible'
    ) {
      return;
    }

    // Keep the cover in place until Clerk and the refreshed route both reflect the target organization.
    setSwitchOverlayState('leaving');
  }, [
    currentOrgId,
    hasRequestedRefresh,
    isRefreshPending,
    organization?.id,
    switchOverlayState,
    switchingOrganizationId
  ]);

  useEffect(() => {
    if (
      !switchingOrganizationId ||
      hasRequestedRefresh ||
      organization?.id !== switchingOrganizationId ||
      switchOverlayState !== 'visible'
    ) {
      return;
    }

    // Wait for Clerk's client state before refreshing, otherwise the request can use the prior org.
    setHasRequestedRefresh(true);
    startRefreshTransition(() => router.refresh());
  }, [
    hasRequestedRefresh,
    organization?.id,
    router,
    startRefreshTransition,
    switchOverlayState,
    switchingOrganizationId
  ]);

  useEffect(() => {
    if (switchOverlayState !== 'leaving') return;

    const timeout = window.setTimeout(() => {
      setSwitchOverlayState('hidden');
      setSwitchingOrganizationId(null);
      setIsSwitching(false);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [switchOverlayState]);

  if (effectiveMemberships.length === 0) {
    return (
      <>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size='lg'
              onClick={() => setAddSheetOpen(true)}
              className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
            >
              <div className='bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
                <Icons.add className='size-4' />
              </div>
              <div
                className={`grid flex-1 text-left text-sm leading-tight transition-all duration-200 ease-in-out ${
                  state === 'collapsed'
                    ? 'invisible max-w-0 overflow-hidden opacity-0'
                    : 'visible max-w-full opacity-100'
                }`}
              >
                <span className='truncate font-medium'>{t('orgSwitcher.createOrganization')}</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {t('orgSwitcher.getStarted')}
                </span>
              </div>
              <Icons.chevronsUpDown
                className={`ml-auto transition-all duration-200 ease-in-out ${
                  state === 'collapsed'
                    ? 'invisible max-w-0 opacity-0'
                    : 'visible max-w-full opacity-100'
                }`}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <AddBusinessOrBrandSheet open={addSheetOpen} onOpenChange={setAddSheetOpen} />
      </>
    );
  }

  const displayMembership =
    effectiveMemberships.find((membership) => membership.organization.id === currentOrgId) ??
    effectiveMemberships[0];
  const displayOrganization = displayMembership?.organization;
  const displayImageUrl = displayOrganization?.imageUrl;

  if (!displayOrganization) {
    return null;
  }

  return (
    <>
      {switchOverlayState !== 'hidden' &&
        createPortal(
          <div
            className={`bg-background text-foreground fixed inset-0 z-[2147483647] flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              switchOverlayState === 'entering'
                ? 'translate-y-full'
                : switchOverlayState === 'leaving'
                  ? '-translate-y-full'
                  : 'translate-y-0'
            }`}
            role='status'
            aria-live='polite'
            aria-label={t('orgSwitcher.switching', { name: switchingOrganizationName })}
          >
            <div className='flex flex-col items-center gap-4 text-center'>
              <div className='border-border flex size-12 items-center justify-center rounded-full border'>
                <Icons.spinner className='text-muted-foreground size-5 animate-spin' />
              </div>
              <p className='text-base font-semibold'>
                {t('orgSwitcher.switching', { name: switchingOrganizationName })}
              </p>
            </div>
          </div>,
          document.body
        )}
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size='lg'
                  className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
                />
              }
            >
              <div className='bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
                {displayImageUrl ? (
                  <Image
                    src={displayImageUrl}
                    alt={displayOrganization.name}
                    width={32}
                    height={32}
                    loading='lazy'
                    unoptimized={displayImageUrl.startsWith('data:')}
                    className='size-full object-cover'
                  />
                ) : (
                  <Icons.galleryVerticalEnd className='size-4' />
                )}
              </div>
              <div
                className={`grid flex-1 text-left text-sm leading-tight transition-all duration-200 ease-in-out ${
                  state === 'collapsed'
                    ? 'invisible max-w-0 overflow-hidden opacity-0'
                    : 'visible max-w-full opacity-100'
                }`}
              >
                <span className='truncate font-medium'>{displayOrganization.name}</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {displayMembership.role || t('orgSwitcher.organization')}
                </span>
              </div>
              <Icons.chevronsUpDown
                className={`ml-auto transition-all duration-200 ease-in-out ${
                  state === 'collapsed'
                    ? 'invisible max-w-0 opacity-0'
                    : 'visible max-w-full opacity-100'
                }`}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='w-(--anchor-width) min-w-56 rounded-lg'
              align='start'
              side={isMobile ? 'bottom' : 'right'}
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className='text-muted-foreground text-xs'>
                  {t('orgSwitcher.organizations')}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuGroup>
                {effectiveMemberships.map((membership) => {
                  const isActive = membership.organization.id === currentOrgId;

                  return (
                    <DropdownMenuItem
                      key={membership.id}
                      onClick={() =>
                        handleOrganizationSwitch(
                          membership.organization.id,
                          membership.organization.name
                        )
                      }
                      className='gap-2 p-2'
                      disabled={isSwitching}
                    >
                      <div className='flex size-6 items-center justify-center overflow-hidden rounded-md border'>
                        {membership.organization.imageUrl ? (
                          <Image
                            src={membership.organization.imageUrl}
                            alt={membership.organization.name}
                            width={24}
                            height={24}
                            loading='lazy'
                            className='size-full object-cover'
                          />
                        ) : (
                          <Icons.galleryVerticalEnd className='size-3.5 shrink-0' />
                        )}
                      </div>
                      {membership.organization.name}
                      {isActive && <Icons.check className='ml-auto size-4' />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem className='gap-2 p-2' onClick={() => setAddSheetOpen(true)}>
                  <div className='flex size-6 items-center justify-center rounded-md border bg-transparent'>
                    <Icons.add className='size-4' />
                  </div>
                  <div className='text-muted-foreground font-medium'>
                    {t('orgSwitcher.addOrganization')}
                  </div>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      <AddBusinessOrBrandSheet open={addSheetOpen} onOpenChange={setAddSheetOpen} />
    </>
  );
}
