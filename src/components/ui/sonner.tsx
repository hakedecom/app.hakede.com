'use client';

import { useTheme } from '@/components/themes/theme-provider';
import { Toaster as Sonner, ToasterProps } from 'sonner';

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className='toaster group'
      richColors
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)'
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            'rounded-xl border shadow-sm backdrop-blur-sm duration-300 ease-out data-[mounted=true]:animate-in data-[mounted=true]:fade-in-0 data-[mounted=true]:zoom-in-95 data-[removed=true]:animate-out data-[removed=true]:fade-out-0 data-[removed=true]:zoom-out-95',
          success:
            'border-emerald-200/70 bg-emerald-500/12 text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-400/12 dark:text-emerald-100'
        }
      }}
      position='top-center'
      {...props}
    />
  );
};

export { Toaster };
