'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useClerk, useOrganization, useUser } from '@clerk/nextjs';
import { getNavGroups } from '@/config/nav-config';
import { useI18n } from '@/i18n/provider';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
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
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { Icons } from '../icons';
import { OrgSwitcher, type OrgSwitcherMembership } from '../org-switcher';

interface AppSidebarProps {
  organizationMemberships: OrgSwitcherMembership[];
  currentOrgId: string | null;
  showVerificationLink: boolean;
  showElementsNav: boolean;
}

/**
 * Keeps a navigation item selected while the user is on one of its nested
 * routes, without treating similarly named routes as descendants.
 */
function isNavItemActive(pathname: string, url: string, exact = false): boolean {
  if (url === '/' || url === '#') {
    return pathname === url;
  }

  return exact ? pathname === url : pathname === url || pathname.startsWith(`${url}/`);
}

export default function AppSidebar({
  organizationMemberships,
  currentOrgId,
  showVerificationLink,
  showElementsNav
}: AppSidebarProps) {
  const pathname = usePathname();
  const { user } = useUser();
  const { organization } = useOrganization();
  const { signOut } = useClerk();
  const router = useRouter();
  const { t } = useI18n();
  const { state: sidebarState } = useSidebar();
  const filteredGroups = useFilteredNavGroups(
    getNavGroups(t, showVerificationLink, showElementsNav)
  );
  const [openItems, setOpenItems] = React.useState<Record<string, boolean>>({});
  const [hoveredCollapsedItem, setHoveredCollapsedItem] = React.useState<string | null>(null);
  const collapsedHoverCloseTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const isCollapsed = sidebarState === 'collapsed';

  const openCollapsedItem = React.useCallback((title: string) => {
    if (collapsedHoverCloseTimer.current) clearTimeout(collapsedHoverCloseTimer.current);
    setHoveredCollapsedItem(title);
  }, []);

  const closeCollapsedItem = React.useCallback(() => {
    if (collapsedHoverCloseTimer.current) clearTimeout(collapsedHoverCloseTimer.current);
    collapsedHoverCloseTimer.current = setTimeout(() => {
      setHoveredCollapsedItem(null);
      collapsedHoverCloseTimer.current = null;
    }, 160);
  }, []);

  React.useEffect(
    () => () => {
      if (collapsedHoverCloseTimer.current) clearTimeout(collapsedHoverCloseTimer.current);
    },
    []
  );

  async function handleSignOut(): Promise<void> {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await fetch('/api/security/device/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store'
      });
    } catch {
      // Clerk sign-out below remains authoritative if the internal revoke service is unavailable.
    }

    try {
      await signOut({ redirectUrl: '/auth/sign-in' });
      window.location.replace('/auth/sign-in');
    } catch {
      window.location.replace('/auth/sign-in');
    }
  }

  React.useEffect(() => {
    setOpenItems({});
  }, [pathname]);

  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader className='group-data-[collapsible=icon]:pt-4'>
        <OrgSwitcher memberships={organizationMemberships} currentOrgId={currentOrgId} />
      </SidebarHeader>
      <SidebarContent className='overflow-x-hidden'>
        {filteredGroups.map((group, groupIndex) => (
          <SidebarGroup key={`${group.label || 'ungrouped'}-${groupIndex}`} className='py-0'>
            {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
            <SidebarMenu>
              {group.items.map((item) => {
                const Icon = item.icon ? Icons[item.icon] : Icons.logo;
                const itemIsActive =
                  isNavItemActive(pathname, item.url) ||
                  Boolean(item.items?.some((subItem) => isNavItemActive(pathname, subItem.url)));

                return item.items && item.items.length > 0 ? (
                  isCollapsed ? (
                    <DropdownMenu
                      key={item.title}
                      open={hoveredCollapsedItem === item.title}
                      onOpenChange={(open) => {
                        if (!open) closeCollapsedItem();
                      }}
                    >
                      <SidebarMenuItem
                        onMouseEnter={() => openCollapsedItem(item.title)}
                        onMouseLeave={closeCollapsedItem}
                      >
                        <DropdownMenuTrigger render={<SidebarMenuButton isActive={itemIsActive} />}>
                          {item.icon && <Icon />}
                          <span>{item.title}</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          side='right'
                          align='start'
                          sideOffset={8}
                          className='w-56'
                          onMouseEnter={() => openCollapsedItem(item.title)}
                          onMouseLeave={closeCollapsedItem}
                        >
                          <DropdownMenuGroup>
                            <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
                          </DropdownMenuGroup>
                          <DropdownMenuSeparator />
                          {item.items.map((subItem) => (
                            <DropdownMenuItem
                              key={subItem.title}
                              render={<Link href={subItem.url} aria-label={subItem.title} />}
                              onClick={closeCollapsedItem}
                            >
                              {subItem.title}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </SidebarMenuItem>
                    </DropdownMenu>
                  ) : (
                    <Collapsible
                      key={item.title}
                      open={itemIsActive || openItems[item.title] === true}
                      onOpenChange={(open) =>
                        setOpenItems((current) => ({ ...current, [item.title]: open }))
                      }
                      render={<SidebarMenuItem />}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={itemIsActive}
                            className='group/collapsible'
                          />
                        }
                      >
                        {item.icon && <Icon />}
                        <span>{item.title}</span>
                        <Icons.chevronRight className='ml-auto transition-transform duration-200 group-data-panel-open/collapsible:rotate-90' />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                render={<Link href={subItem.url} aria-label={subItem.title} />}
                                isActive={isNavItemActive(pathname, subItem.url, true)}
                              >
                                <span>{subItem.title}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  )
                ) : (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      render={<Link href={item.url} aria-label={item.title} />}
                      tooltip={item.title}
                      isActive={itemIsActive}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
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
                {user && <UserAvatarProfile className='h-8 w-8 rounded-lg' showInfo user={user} />}
                <Icons.chevronsDown className='ml-auto size-4' />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className='w-(--anchor-width) min-w-56 rounded-lg'
                side='bottom'
                align='end'
                sideOffset={4}
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className='p-0 font-normal'>
                    <div className='px-1 py-1.5'>
                      {user && (
                        <UserAvatarProfile className='h-8 w-8 rounded-lg' showInfo user={user} />
                      )}
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  {organization && (
                    <DropdownMenuItem onClick={() => router.push('/dashboard/billing')}>
                      <Icons.creditCard className='mr-2 h-4 w-4' />
                      {t('userMenu.billing')}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => router.push('/dashboard/notifications')}>
                    <Icons.notification className='mr-2 h-4 w-4' />
                    {t('userMenu.notifications')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/settings')}>
                    <Icons.settings className='mr-2 h-4 w-4' />
                    {t('common.settings')}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem disabled={isSigningOut} onClick={() => void handleSignOut()}>
                    {isSigningOut ? (
                      <Icons.spinner aria-hidden className='mr-2 h-4 w-4 animate-spin' />
                    ) : (
                      <Icons.logout aria-hidden className='mr-2 h-4 w-4' />
                    )}
                    {t('userMenu.signOut')}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
      {isSigningOut
        ? createPortal(
            <div
              className='fixed inset-0 z-[2147483647] grid place-items-center bg-background'
              role='status'
              aria-live='polite'
              aria-label={t('userMenu.signOut')}
            >
              <Icons.spinner aria-hidden className='size-6 animate-spin' />
            </div>,
            document.body
          )
        : null}
    </Sidebar>
  );
}
