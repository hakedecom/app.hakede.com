import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type ActionButtonProps = {
  children: ReactNode;
  href?: string;
  icon?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'neutral' | 'white' | 'bank-blue';
  hoverTone?: 'none' | 'bank-blue';
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  disabled?: boolean;
};

const sizeClasses = {
  sm: 'h-7 px-2 text-xs',
  md: 'h-8 px-2.5 text-sm',
  lg: 'h-9 px-3 text-sm'
} as const;

const toneClasses = {
  neutral: 'bg-[#f5f6f8] text-[#24324a] hover:bg-[#f5f6f8]',
  white: 'bg-black text-white dark:bg-white dark:text-black',
  'bank-blue': 'bg-blue-600 text-white hover:bg-blue-700'
} as const;

export function ActionButton({
  children,
  href,
  icon,
  size = 'sm',
  tone = 'neutral',
  hoverTone = 'none',
  className,
  onClick,
  ariaLabel,
  disabled = false
}: ActionButtonProps) {
  const classes = cn(
    'inline-flex w-fit min-w-0 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50',
    toneClasses[tone],
    hoverTone === 'bank-blue' &&
      'hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white',
    sizeClasses[size],
    className
  );

  const content = (
    <>
      {icon}
      <span className='whitespace-nowrap'>{children}</span>
    </>
  );

  if (href) {
    return (
      <a href={href} className={classes} aria-label={ariaLabel}>
        {content}
      </a>
    );
  }

  return (
    <button
      type='button'
      className={classes}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {content}
    </button>
  );
}
