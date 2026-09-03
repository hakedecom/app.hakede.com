'use client';

import React from 'react';
import type { Messages } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { I18nProvider } from '@/i18n/provider';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';

export default function Providers({
  activeThemeValue,
  locale,
  messages,
  children
}: {
  activeThemeValue: string;
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  return (
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <I18nProvider locale={locale} messages={messages}>
        <QueryProvider>{children}</QueryProvider>
      </I18nProvider>
    </ActiveThemeProvider>
  );
}
