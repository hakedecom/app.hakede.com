'use client';

import { useI18n } from '@/i18n/provider';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

type BreadcrumbItem = {
  title: string;
  link: string;
};

const routeTitleKeys: Record<string, string> = {
  dashboard: 'breadcrumbs.dashboard',
  employee: 'breadcrumbs.employee',
  product: 'breadcrumbs.product',
  overview: 'breadcrumbs.overview',
  verification: 'breadcrumbs.verification',
  workspaces: 'breadcrumbs.workspaces',
  team: 'breadcrumbs.team',
  users: 'breadcrumbs.users',
  profile: 'breadcrumbs.profile',
  notifications: 'breadcrumbs.notifications',
  billing: 'breadcrumbs.billing',
  forms: 'breadcrumbs.forms',
  basic: 'breadcrumbs.basic',
  'multi-step': 'breadcrumbs.multiStep',
  advanced: 'breadcrumbs.advanced',
  'sheet-form': 'breadcrumbs.sheetForm',
  'react-query': 'breadcrumbs.reactQuery',
  elements: 'breadcrumbs.elements',
  icons: 'breadcrumbs.icons',
  exclusive: 'breadcrumbs.exclusive'
};

export function useBreadcrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();

  const breadcrumbs = useMemo(() => {
    const segments = pathname.split('/').filter(Boolean);

    return segments.map((segment, index) => {
      const path = `/${segments.slice(0, index + 1).join('/')}`;
      const translationKey = routeTitleKeys[segment];

      return {
        title: translationKey
          ? t(translationKey)
          : segment
              .split('-')
              .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
              .join(' '),
        link: path
      };
    });
  }, [pathname, t]);

  return breadcrumbs as BreadcrumbItem[];
}
