'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { THEME_MODE_COOKIE_NAME, type ThemeMode } from './theme-mode';

type ThemeContextValue = {
  theme: ThemeMode;
  resolvedTheme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
};

type ThemeProviderProps = {
  children: ReactNode;
  defaultTheme?: ThemeMode;
  attribute?: 'class';
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
  enableColorScheme?: boolean;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function persistTheme(theme: ThemeMode): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
  try {
    window.localStorage.setItem('theme', theme);
  } catch {
    // The cookie still preserves the choice when browser storage is unavailable.
  }
  document.cookie = `${THEME_MODE_COOKIE_NAME}=${theme}; path=/; max-age=31536000; SameSite=Lax${
    window.location.protocol === 'https:' ? '; Secure' : ''
  }`;
}

function readStoredTheme(): ThemeMode | null {
  try {
    const storedTheme = window.localStorage.getItem('theme');
    return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null;
  } catch {
    return null;
  }
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

export default function ThemeProvider({ children, defaultTheme = 'light' }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeMode>(defaultTheme);

  const setTheme = useCallback((nextTheme: ThemeMode): void => {
    // Persist before React schedules a navigation or a view transition.
    persistTheme(nextTheme);
    setThemeState(nextTheme);
  }, []);

  useEffect(() => {
    const restoredTheme = readStoredTheme() ?? defaultTheme;
    persistTheme(restoredTheme);
    setThemeState(restoredTheme);
  }, [defaultTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme: theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
