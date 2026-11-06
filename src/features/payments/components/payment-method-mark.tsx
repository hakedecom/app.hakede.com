import { cn } from '@/lib/utils';

function normalizedNetwork(network: string, method: string) {
  return `${network} ${method}`.trim().toLowerCase().replaceAll('_', ' ');
}

export function PaymentMethodMark({
  network,
  method,
  className
}: {
  network?: string;
  method?: string;
  className?: string;
}) {
  const value = normalizedNetwork(network ?? '', method ?? '');
  if (value.includes('visa')) {
    return (
      <span
        aria-label='Visa'
        className={cn(
          'rounded bg-[#1434cb] px-1.5 py-0.5 text-[10px] font-black tracking-tight text-white',
          className
        )}
      >
        VISA
      </span>
    );
  }
  if (value.includes('mastercard')) {
    return (
      <span
        aria-label='Mastercard'
        className={cn('relative inline-flex h-4 w-6 items-center', className)}
      >
        <i className='absolute left-0 size-4 rounded-full bg-[#eb001b]' />
        <i className='absolute right-0 size-4 rounded-full bg-[#f79e1b] mix-blend-multiply' />
      </span>
    );
  }
  if (value.includes('american express') || value.includes('amex')) {
    return (
      <span
        aria-label='American Express'
        className={cn(
          'rounded bg-[#1f8acb] px-1.5 py-0.5 text-[9px] font-black tracking-tight text-white',
          className
        )}
      >
        AMEX
      </span>
    );
  }
  if (value.includes('cash app') || value.includes('cashapp')) {
    return (
      <span
        aria-label='Cash App'
        className={cn(
          'rounded bg-[#00d632] px-1.5 py-0.5 text-[10px] font-black text-white',
          className
        )}
      >
        $
      </span>
    );
  }
  if (value.includes('paypal')) {
    return (
      <span
        aria-label='PayPal'
        className={cn(
          'rounded bg-[#003087] px-1.5 py-0.5 text-[10px] font-black text-white',
          className
        )}
      >
        P
      </span>
    );
  }
  return (
    <span
      aria-label={method || 'Payment method'}
      className={cn(
        'rounded border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground',
        className
      )}
    >
      CARD
    </span>
  );
}
