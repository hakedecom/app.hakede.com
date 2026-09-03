'use client';

import { createContext, useContext, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LOCALE_COOKIE_NAME, localeOptions, type Locale } from './config';
import type { Messages, TranslationValues } from './index';
import { translate } from './translate';

type I18nContextValue = {
  locale: Locale;
  messages: Messages;
  isPending: boolean;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: TranslationValues) => string;
};

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({
  locale,
  messages,
  children
}: {
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [currentLocale, setCurrentLocale] = useState(locale);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setCurrentLocale(locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    return {
      locale: currentLocale,
      messages,
      isPending,
      setLocale: (nextLocale) => {
        if (nextLocale === currentLocale) return;

        document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = nextLocale;
        setCurrentLocale(nextLocale);
        startTransition(() => {
          router.refresh();
        });
      },
      t: (key, values) => translate(messages, key, values)
    };
  }, [currentLocale, isPending, messages, router]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }

  return {
    ...context,
    locales: localeOptions
  };
}
