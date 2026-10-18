'use client';

import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useTheme } from './theme-provider';

export function ThemeModeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Icons.brightness />
    </Button>
  );
}
