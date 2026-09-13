'use client';

import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import * as React from 'react';
import { useTheme } from './theme-provider';

export function ThemeModeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  const handleThemeToggle = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const nextTheme = isDark ? 'light' : 'dark';
      const root = document.documentElement;
      const documentWithTransition = document as Document & {
        startViewTransition?: (callback: () => void) => unknown;
      };

      if (!documentWithTransition.startViewTransition) {
        setTheme(nextTheme);
        return;
      }

      root.style.setProperty('--x', `${event.clientX}px`);
      root.style.setProperty('--y', `${event.clientY}px`);
      documentWithTransition.startViewTransition.call(document, () => setTheme(nextTheme));
    },
    [isDark, setTheme]
  );

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={handleThemeToggle}
    >
      <Icons.brightness />
    </Button>
  );
}
