type SettingsIcon =
  | 'account'
  | 'workspace'
  | 'badgeCheck'
  | 'product'
  | 'teams'
  | 'mail'
  | 'code'
  | 'trendingUp'
  | 'creditCard'
  | 'sales'
  | 'settings'
  | 'billing'
  | 'clock'
  | 'slash'
  | 'warning'
  | 'palette';

export interface SettingsDirectoryItem {
  slug: string;
  titleKey: string;
  descriptionKey: string;
  icon: SettingsIcon;
}

interface SettingsDirectoryGroup {
  titleKey: string;
  items: SettingsDirectoryItem[];
}

function directoryItem(slug: string, icon: SettingsIcon): SettingsDirectoryItem {
  return {
    slug,
    icon,
    titleKey: `settings.directory.items.${slug}.title`,
    descriptionKey: `settings.directory.items.${slug}.description`
  };
}

export const settingsDirectoryGroups: SettingsDirectoryGroup[] = [
  {
    titleKey: 'settings.directory.groups.profile',
    items: [directoryItem('account', 'account'), directoryItem('admin-menu', 'settings')]
  },
  {
    titleKey: 'settings.directory.groups.business',
    items: [
      directoryItem('business', 'workspace'),
      directoryItem('verification', 'badgeCheck'),
      directoryItem('storefront', 'product'),
      directoryItem('team-access', 'teams'),
      directoryItem('communication', 'mail'),
      directoryItem('tracking-integrations', 'code'),
      directoryItem('reports', 'trendingUp')
    ]
  },
  {
    titleKey: 'settings.directory.groups.payments',
    items: [
      directoryItem('payment-methods', 'creditCard'),
      directoryItem('pricing', 'sales'),
      directoryItem('promotions', 'badgeCheck'),
      directoryItem('byop', 'settings'),
      directoryItem('subscriptions', 'billing'),
      directoryItem('revenue-recovery', 'clock'),
      directoryItem('payouts', 'sales'),
      directoryItem('blocklist', 'slash'),
      directoryItem('dispute-resolution', 'warning'),
      directoryItem('branding-appearance', 'palette')
    ]
  }
];

export function getSettingsDirectoryItem(slug: string): SettingsDirectoryItem | undefined {
  return settingsDirectoryGroups.flatMap((group) => group.items).find((item) => item.slug === slug);
}
