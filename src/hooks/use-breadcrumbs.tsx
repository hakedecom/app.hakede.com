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
  sales: 'breadcrumbs.sales',
  subscriptions: 'breadcrumbs.subscriptions',
  'license-keys': 'breadcrumbs.licenseKeys',
  discounts: 'breadcrumbs.discounts',
  milestones: 'breadcrumbs.milestones',
  employee: 'breadcrumbs.employee',
  product: 'breadcrumbs.product',
  products: 'items.products',
  'add-ons': 'breadcrumbs.addOns',
  collections: 'breadcrumbs.collections',
  meters: 'breadcrumbs.meters',
  credits: 'breadcrumbs.credits',
  entitlements: 'breadcrumbs.entitlements',
  overview: 'breadcrumbs.overview',
  verification: 'breadcrumbs.verification',
  users: 'breadcrumbs.users',
  customers: 'breadcrumbs.customers',
  developer: 'breadcrumbs.developer',
  'api-keys': 'breadcrumbs.apiKeys',
  webhooks: 'breadcrumbs.webhooks',
  profile: 'breadcrumbs.profile',
  notifications: 'breadcrumbs.notifications',
  billing: 'breadcrumbs.billing',
  forms: 'breadcrumbs.forms',
  basic: 'breadcrumbs.basic',
  'multi-step': 'breadcrumbs.multiStep',
  advanced: 'breadcrumbs.advanced',
  'sheet-form': 'breadcrumbs.sheetForm',
  elements: 'breadcrumbs.elements',
  icons: 'breadcrumbs.icons',
  exclusive: 'breadcrumbs.exclusive'
};

export function useBreadcrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();

  const breadcrumbs = useMemo(() => {
    const segments = pathname.split('/').filter(Boolean);
    const breadcrumbSegments = segments[0] === 'customers' ? ['dashboard', ...segments] : segments;

    return breadcrumbSegments.map((segment, index) => {
      const path =
        segment === 'dashboard'
          ? '/dashboard/overview'
          : `/${segments.slice(0, index + (segments[0] === 'customers' ? 0 : 1)).join('/')}`;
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
