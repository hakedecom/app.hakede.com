import DashboardLayout from '../dashboard/layout';
import { I18nProvider } from '@/i18n/provider';
import { getServerI18n } from '@/i18n/server';

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { locale, messages } = await getServerI18n();

  return (
    <I18nProvider locale={locale} messages={messages}>
      <DashboardLayout>{children}</DashboardLayout>
    </I18nProvider>
  );
}
