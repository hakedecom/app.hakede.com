import type { NavGroup } from '@/types';

type Translate = (key: string, values?: Record<string, string | number>) => string;

export function getNavGroups(t: Translate, showVerificationLink = true): NavGroup[] {
  return [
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
          title: t('nav.items.workspaces'),
          url: '/dashboard/workspaces',
          icon: 'workspace',
          isActive: false,
          items: []
        },
        {
          title: t('nav.items.teams'),
          url: '/dashboard/workspaces/team',
          icon: 'teams',
          isActive: false,
          items: [],
          access: { requireOrg: true }
        },
        {
          title: t('nav.items.product'),
          url: '/dashboard/product',
          icon: 'product',
          shortcut: ['p', 'p'],
          isActive: false,
          items: []
        },
        {
          title: t('nav.items.users'),
          url: '/dashboard/users',
          icon: 'teams',
          shortcut: ['u', 'u'],
          isActive: false,
          items: []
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
          title: t('nav.items.reactQuery'),
          url: '/dashboard/react-query',
          icon: 'code',
          isActive: false,
          items: []
        },
        {
          title: t('nav.items.icons'),
          url: '/dashboard/elements/icons',
          icon: 'palette',
          isActive: false,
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
          items: [
            {
              title: t('nav.items.profile'),
              url: '/dashboard/profile',
              icon: 'profile',
              shortcut: ['m', 'm']
            },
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
    }
  ];
}

export const navGroups: NavGroup[] = getNavGroups((key) => key);
