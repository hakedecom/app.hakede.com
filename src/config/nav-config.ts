import type { NavGroup } from '@/types';

type Translate = (key: string, values?: Record<string, string | number>) => string;

export function getNavGroups(
  t: Translate,
  showVerificationLink = true,
  showElementsNav = true
): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: t('nav.groups.overview'),
      items: [
        ...(showVerificationLink
          ? [
              {
                title: t('nav.items.verification'),
                url: '/dashboard/verification',
                icon: 'badgeCheck' as const,
                isActive: false,
                items: []
              }
            ]
          : []),
        {
          title: t('nav.items.dashboard'),
          url: '/dashboard/overview',
          icon: 'dashboard',
          isActive: false,
          shortcut: ['d', 'd'],
          items: []
        },
        {
          title: t('nav.items.products'),
          url: '#',
          icon: 'product',
          shortcut: ['p', 'p'],
          isActive: false,
          items: [
            {
              title: t('nav.items.product'),
              url: '/dashboard/product',
              icon: 'product'
            },
            {
              title: t('nav.items.addOns'),
              url: '/dashboard/product/add-ons',
              icon: 'product'
            },
            {
              title: t('nav.items.collections'),
              url: '/dashboard/product/collections',
              icon: 'product'
            },
            {
              title: t('nav.items.meters'),
              url: '/dashboard/product/meters',
              icon: 'product'
            },
            {
              title: t('nav.items.credits'),
              url: '/dashboard/product/credits',
              icon: 'product'
            }
          ]
        },
        {
          title: t('nav.items.entitlements'),
          url: '/dashboard/entitlements',
          icon: 'puzzle',
          isActive: false,
          items: []
        },
        {
          title: t('nav.items.sales'),
          url: '#',
          icon: 'sales',
          isActive: false,
          items: [
            {
              title: t('nav.items.subscriptions'),
              url: '/dashboard/sales/subscriptions',
              icon: 'billing'
            },
            {
              title: t('nav.items.licenseKeys'),
              url: '/dashboard/sales/license-keys',
              icon: 'key'
            },
            { title: t('nav.items.discounts'), url: '/dashboard/sales/discounts', icon: 'billing' },
            {
              title: t('nav.items.milestones'),
              url: '/dashboard/sales/milestones',
              icon: 'trendingUp'
            }
          ]
        },
        {
          title: t('nav.items.transactions'),
          url: '#',
          icon: 'billing',
          isActive: false,
          items: [
            {
              title: t('nav.items.payments'),
              url: '/dashboard/transactions/payments',
              icon: 'billing'
            }
          ]
        },
        {
          title: t('nav.items.customers'),
          url: '/customers',
          icon: 'teams',
          shortcut: ['u', 'u'],
          isActive: false,
          items: []
        },
        {
          title: t('nav.items.developer'),
          url: '#',
          icon: 'code',
          isActive: true,
          items: [
            { title: t('nav.items.apiKeys'), url: '/developer/api-keys', icon: 'key' },
            { title: t('nav.items.webhooks'), url: '/developer/webhooks', icon: 'code' }
          ]
        }
      ]
    },
    {
      label: t('nav.groups.elements'),
      items: [
        {
          title: t('nav.items.forms'),
          url: '#',
          icon: 'forms',
          isActive: true,
          access: { emailDomain: 'hakede.com' },
          items: [
            {
              title: t('nav.items.basicForm'),
              url: '/dashboard/forms/basic',
              icon: 'forms',
              shortcut: ['f', 'f']
            },
            {
              title: t('nav.items.multiStepForm'),
              url: '/dashboard/forms/multi-step',
              icon: 'forms'
            },
            {
              title: t('nav.items.sheetDialog'),
              url: '/dashboard/forms/sheet-form',
              icon: 'forms'
            },
            {
              title: t('nav.items.advancedPatterns'),
              url: '/dashboard/forms/advanced',
              icon: 'forms'
            }
          ]
        },
        {
          title: t('nav.items.icons'),
          url: '/dashboard/elements/icons',
          icon: 'palette',
          isActive: false,
          access: { emailDomain: 'hakede.com' },
          items: []
        }
      ]
    },
    {
      label: '',
      items: [
        {
          title: t('nav.groups.pro'),
          url: '#',
          icon: 'pro',
          isActive: false,
          access: { emailDomain: 'hakede.com' },
          items: [
            {
              title: t('nav.items.exclusive'),
              url: '/dashboard/exclusive',
              icon: 'exclusive',
              shortcut: ['e', 'e']
            }
          ]
        },
        {
          title: t('nav.groups.account'),
          url: '#',
          icon: 'account',
          isActive: true,
          access: { emailDomain: 'hakede.com' },
          items: [
            {
              title: t('nav.items.notifications'),
              url: '/dashboard/notifications',
              icon: 'notification',
              shortcut: ['n', 'n']
            },
            {
              title: t('nav.items.billing'),
              url: '/dashboard/billing',
              icon: 'billing',
              shortcut: ['b', 'b'],
              access: { requireOrg: true }
            },
            {
              title: t('nav.items.login'),
              shortcut: ['l', 'l'],
              url: '/',
              icon: 'login'
            }
          ]
        }
      ]
    },
    {
      label: '',
      items: [
        {
          title: t('nav.items.payouts'),
          url: '#',
          icon: 'billing',
          isActive: false,
          items: [
            { title: t('nav.items.payouts'), url: '/business/payouts', icon: 'billing' },
            { title: t('nav.items.balances'), url: '/business/balances', icon: 'billing' }
          ]
        }
      ]
    }
  ];

  return showElementsNav
    ? groups
    : groups.filter(
        (group) =>
          group.label !== t('nav.groups.elements') &&
          !group.items.every((item) => item.access?.emailDomain === 'hakede.com')
      );
}

export const navGroups: NavGroup[] = getNavGroups((key) => key);
