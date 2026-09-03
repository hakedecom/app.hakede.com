'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useClerk } from '@clerk/nextjs';
import { Icons } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';
import { useI18n } from '@/i18n/provider';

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
  const { t } = useI18n();
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    console.info('[OrgSwitcher] state', {
      activeOrganizationId: currentOrgId,
      membershipCount: memberships.length,
      isSwitching
    });
  }, [currentOrgId, isSwitching, memberships.length]);

  if (memberships.length === 0) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size='lg'
            onClick={() => router.push('/dashboard/workspaces')}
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
    );
  }

  const displayMembership =
    memberships.find((membership) => membership.organization.id === currentOrgId) ?? memberships[0];
  const displayOrganization = displayMembership?.organization;

  if (!displayOrganization) {
    return null;
  }

  const handleOrganizationSwitch = async (organizationId: string) => {
    if (organizationId === currentOrgId || isSwitching) {
      if (process.env.NODE_ENV === 'development') {
        console.info('[OrgSwitcher] switch skipped', {
          activeOrganizationId: currentOrgId,
          requestedOrganizationId: organizationId,
          isSwitching
        });
      }
      return;
    }

    try {
      if (process.env.NODE_ENV === 'development') {
        console.info('[OrgSwitcher] setActive requested', {
          activeOrganizationId: currentOrgId,
          requestedOrganizationId: organizationId
        });
      }

      setIsSwitching(true);
      await clerk.setActive({ organization: organizationId });

      if (process.env.NODE_ENV === 'development') {
        console.info('[OrgSwitcher] setActive resolved', {
          activeOrganizationId: organizationId
        });
      }

      router.refresh();
    } catch (error) {
      console.error('Failed to switch organization:', error);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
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
              {displayOrganization.hasImage && displayOrganization.imageUrl ? (
                <Image
                  src={displayOrganization.imageUrl}
                  alt={displayOrganization.name}
                  width={32}
                  height={32}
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
              {memberships.map((membership, index) => {
                const isActive = membership.organization.id === currentOrgId;

                return (
                  <DropdownMenuItem
                    key={membership.id}
                    onClick={() => handleOrganizationSwitch(membership.organization.id)}
                    className='gap-2 p-2'
                    disabled={isSwitching}
                  >
                    <div className='flex size-6 items-center justify-center overflow-hidden rounded-md border'>
                      {membership.organization.hasImage && membership.organization.imageUrl ? (
                        <Image
                          src={membership.organization.imageUrl}
                          alt={membership.organization.name}
                          width={24}
                          height={24}
                          className='size-full object-cover'
                        />
                      ) : (
                        <Icons.galleryVerticalEnd className='size-3.5 shrink-0' />
                      )}
                    </div>
                    {membership.organization.name}
                    {isActive && <Icons.check className='ml-auto size-4' />}
                    {!isActive && <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className='gap-2 p-2'
                onClick={() => router.push('/dashboard/workspaces')}
              >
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
  );
}
