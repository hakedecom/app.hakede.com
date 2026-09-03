import type { enUS } from '@clerk/localizations';
import type { Locale } from '@/i18n/config';

const clerkLocalizations: Record<Locale, () => Promise<typeof enUS>> = {
  en: () => import('@clerk/localizations/en-US').then((module) => module.enUS),
  tr: () => import('@clerk/localizations/tr-TR').then((module) => module.trTR)
};

export async function loadClerkLocalization(locale: Locale): Promise<typeof enUS> {
  const loader = clerkLocalizations[locale] ?? clerkLocalizations.en;
  return loader();
}
