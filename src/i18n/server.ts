import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE_NAME, type Locale } from './config';
import { getMessages } from './index';
import { translate } from './translate';

function inferLocale(acceptLanguage: string): Locale {
  const requestedLocales = acceptLanguage
    .split(',')
    .map((entry) => entry.split(';')[0]?.trim().toLowerCase())
    .filter(Boolean);

  for (const requestedLocale of requestedLocales) {
    if (isLocale(requestedLocale)) {
      return requestedLocale;
    }

    const baseLocale = requestedLocale.split('-')[0];
    if (baseLocale && isLocale(baseLocale)) {
      return baseLocale;
    }
  }

  return DEFAULT_LOCALE;
}

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  if (cookieLocale && isLocale(cookieLocale)) {
    return cookieLocale;
  }

  const headerStore = await headers();
  const acceptLanguage = headerStore.get('accept-language') ?? '';

  return inferLocale(acceptLanguage);
}

export async function getServerI18n() {
  const locale = await getServerLocale();
  const messages = getMessages(locale);

  return {
    locale,
    messages,
    t: (key: string, values?: Record<string, string | number>) => translate(messages, key, values)
  };
}

export function getLocaleFromRequest(acceptLanguage: string, cookieLocale?: string): Locale {
  if (cookieLocale && isLocale(cookieLocale)) {
    return cookieLocale;
  }

  return inferLocale(acceptLanguage);
}
