import Providers from '@/components/layout/providers';
import { AuthDebugListener } from '@/features/auth/components/auth-debug-listener';
import { ClerkSessionRecovery } from '@/features/auth/components/clerk-session-recovery';
import { fontVariables } from '@/components/themes/font.config';
import { DEFAULT_THEME, THEMES } from '@/components/themes/theme.config';
import ThemeProvider from '@/components/themes/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { getServerI18n } from '@/i18n/server';
import { loadClerkLocalization } from '@/lib/clerk-localization';
import { getClerkLocalization } from '@/lib/clerk-provider-config';
import { cn } from '@/lib/utils';
import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import '../styles/globals.css';

const META_THEME_COLORS = {
  light: '#ffffff',
  dark: '#09090b'
};

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'Hakede',
  description:
    'Hakede admin panel. Built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
  openGraph: {
    title: 'Hakede',
    description:
      'Hakede admin panel. Built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
    siteName: 'Hakede',
    type: 'website',
    images: [
      {
        url: '/shadcn-dashboard.png',
        width: 3200,
        height: 1600,
        alt: 'Hakede overview page'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hakede',
    description:
      'Hakede admin panel. Built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
    images: ['/shadcn-dashboard.png']
  }
};

export const viewport: Viewport = {
  themeColor: META_THEME_COLORS.light
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ locale, messages }, cookieStore] = await Promise.all([getServerI18n(), cookies()]);
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const isValidTheme = THEMES.some((theme) => theme.value === activeThemeValue);
  const themeToApply = isValidTheme ? activeThemeValue! : DEFAULT_THEME;
  const clerkLocalization = await loadClerkLocalization(locale);
  const mergedClerkLocalization = getClerkLocalization(clerkLocalization, locale, messages);

  return (
    <html lang={locale} suppressHydrationWarning data-theme={themeToApply}>
      <head>
        <script
          id='theme-bootstrap'
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (!('theme' in localStorage)) {
                  localStorage.theme = 'light'
                }
                if (localStorage.theme === 'dark') {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <body
        className={cn(
          'bg-background overflow-x-hidden overscroll-none font-sans antialiased',
          fontVariables
        )}
      >
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NuqsAdapter>
          <ClerkProvider
            localization={mergedClerkLocalization}
            appearance={{
              variables: {
                colorPrimary: 'var(--primary)',
                colorPrimaryForeground: 'var(--primary-foreground)',
                colorDanger: 'var(--destructive)',
                colorBackground: 'var(--card)',
                colorForeground: 'var(--foreground)',
                colorMuted: 'var(--muted)',
                colorMutedForeground: 'var(--muted-foreground)',
                colorInput: 'var(--input)',
                colorInputForeground: 'var(--foreground)',
                colorBorder: 'var(--border)',
                colorRing: 'var(--ring)',
                fontFamily: 'var(--font-sans)'
              }
            }}
          >
            <ClerkSessionRecovery />
            <AuthDebugListener />
            <ThemeProvider
              attribute='class'
              defaultTheme='light'
              enableSystem={false}
              disableTransitionOnChange
              enableColorScheme
            >
              <Providers activeThemeValue={themeToApply} locale={locale} messages={messages}>
                <Toaster />
                {children}
              </Providers>
            </ThemeProvider>
          </ClerkProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
