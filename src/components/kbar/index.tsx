'use client';

import { Kbd } from '@/components/ui/kbd';
import { getNavGroups } from '@/config/nav-config';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import type { Messages, TranslationValues } from '@/i18n';
import { translate } from '@/i18n/translate';
import { KBarAnimator, KBarPortal, KBarPositioner, KBarProvider, KBarSearch } from 'kbar';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import RenderResults from './render-result';

export default function KBar({
  children,
  messages,
  showElementsNav = true
}: {
  children: React.ReactNode;
  messages: Messages;
  showElementsNav?: boolean;
}) {
  const router = useRouter();
  const t = useMemo(
    () => (key: string, values?: TranslationValues) => translate(messages, key, values),
    [messages]
  );
  const filteredGroups = useFilteredNavGroups(getNavGroups(t, true, showElementsNav));

  const actions = useMemo(() => {
    const navigateTo = (url: string) => {
      router.push(url);
    };

    const allItems = filteredGroups.flatMap((group) => group.items);

    return allItems.flatMap((navItem) => {
      const baseAction =
        navItem.url !== '#'
          ? {
              id: `${navItem.title.toLowerCase()}Action`,
              name: navItem.title,
              shortcut: navItem.shortcut,
              keywords: navItem.title.toLowerCase(),
              section: t('kbar.sectionNavigation'),
              subtitle: t('kbar.goTo', { title: navItem.title }),
              perform: () => navigateTo(navItem.url)
            }
          : null;

      const childActions =
        navItem.items?.map((childItem) => ({
          id: `${childItem.title.toLowerCase()}Action`,
          name: childItem.title,
          shortcut: childItem.shortcut,
          keywords: childItem.title.toLowerCase(),
          section: navItem.title,
          subtitle: t('kbar.goTo', { title: childItem.title }),
          perform: () => navigateTo(childItem.url)
        })) ?? [];

      return baseAction ? [baseAction, ...childActions] : childActions;
    });
  }, [filteredGroups, router, t]);

  return (
    <KBarProvider actions={actions}>
      <KBarComponent t={t}>{children}</KBarComponent>
    </KBarProvider>
  );
}

const KBarComponent = ({
  children,
  t
}: {
  children: React.ReactNode;
  t: (key: string, values?: TranslationValues) => string;
}) => {
  return (
    <>
      <KBarPortal>
        <KBarPositioner className='bg-black/10 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-99999 flex items-start! justify-center p-4! pt-[14vh]!'>
          <KBarAnimator className='bg-popover text-popover-foreground ring-foreground/10 relative mx-auto w-full max-w-[600px] overflow-hidden rounded-xl shadow-lg ring-1'>
            <div className='bg-popover sticky top-0 z-10 border-b'>
              <KBarSearch
                defaultPlaceholder={t('common.search')}
                className='placeholder:text-muted-foreground w-full border-none bg-transparent px-4 py-3.5 text-sm outline-hidden focus:ring-0 focus:outline-hidden'
              />
            </div>
            <div className='h-[400px]'>
              <RenderResults />
            </div>
            <div className='text-muted-foreground flex items-center gap-3 border-t px-3 py-2 text-xs'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> {t('kbar.navigate')}
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd> {t('kbar.open')}
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd> {t('kbar.close')}
              </span>
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
};
