export const ORIGINAL_PATH_HEADER = 'x-hakede-original-path';

export function sanitizeDashboardReturnTo(value: string | null | undefined): string {
  if (!value || value.length > 2048 || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard/overview';
  }

  try {
    const url = new URL(value, 'https://hakede.local');
    if (url.origin !== 'https://hakede.local') return '/dashboard/overview';
    if (url.pathname !== '/dashboard' && !url.pathname.startsWith('/dashboard/')) {
      return '/dashboard/overview';
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/dashboard/overview';
  }
}
