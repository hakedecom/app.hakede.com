'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import type { Payment } from '../api/types';
import { formatPaymentMoney } from './payment-presentation';

type ShareTheme = 'ocean' | 'citrus';

interface PaymentShareDialogProps {
  payment: Payment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type MirroredBrand = {
  id: string;
  name: string;
  primary: boolean;
  logoDataUrl: string | null;
};

async function getMirroredBrands(): Promise<MirroredBrand[]> {
  const response = await fetch('/api/business/brands', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load payment brands (HTTP ${response.status})`);
  const body = (await response.json()) as { items?: MirroredBrand[] };
  return body.items ?? [];
}

function escapeSvg(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const escaped: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;'
    };
    return escaped[character];
  });
}

function businessInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

async function logoAsDataUri(url: string) {
  try {
    const response = await fetch(url);
    const contentType = response.headers.get('content-type') ?? '';
    const contentLength = Number(response.headers.get('content-length') ?? '0');
    if (
      !response.ok ||
      !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(contentType) ||
      contentLength > 1_000_000
    ) {
      return null;
    }
    const blob = await response.blob();
    if (blob.size > 1_000_000) return null;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(String(reader.result)), { once: true });
      reader.addEventListener('error', () => reject(reader.error), { once: true });
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function imageFromUrl(url: string) {
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.addEventListener('load', () => resolve(image), { once: true });
    image.addEventListener('error', () => reject(new Error('Could not render payment card')), {
      once: true
    });
    image.src = url;
  });
}

async function canvasPngBlob(canvas: HTMLCanvasElement) {
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not render payment card'))),
      'image/png'
    );
  });
}

export function PaymentShareDialog({ payment, open, onOpenChange }: PaymentShareDialogProps) {
  const { locale, t } = useI18n();
  const [theme, setTheme] = useState<ShareTheme>('ocean');
  const [includeBusiness, setIncludeBusiness] = useState(true);
  const { data: mirroredBrands = [] } = useQuery({
    queryKey: ['business-brands', 'payment-share'],
    queryFn: getMirroredBrands,
    enabled: open && payment !== null,
    staleTime: 5 * 60 * 1000
  });

  if (!payment) return null;

  const primaryBrand = mirroredBrands.find((brand) => brand.primary);
  const businessName = primaryBrand?.name.trim() ?? '';
  const businessImageUrl = primaryBrand?.logoDataUrl ?? '';
  const initials = businessInitials(businessName);
  const showBusiness = includeBusiness && Boolean(businessName);
  const amount = formatPaymentMoney(payment.total_amount, payment.currency, locale);
  const themeClasses = theme === 'ocean' ? 'bg-sky-700 text-white' : 'bg-lime-100 text-slate-950';

  async function downloadCard() {
    const background = theme === 'ocean' ? '#0369a1' : '#ecfccb';
    const foreground = theme === 'ocean' ? '#ffffff' : '#172554';
    const hakedeMarkUrl = new URL(
      '/brand/favicon-mark-navy.svg',
      window.location.origin
    ).toString();
    const wiseFontUrl = new URL('/fonts/wise-sans-heavy.woff2', window.location.origin).toString();
    const interFontUrl = new URL('/fonts/inter-latin.woff2', window.location.origin).toString();
    const interExtFontUrl = new URL(
      '/fonts/inter-latin-ext.woff2',
      window.location.origin
    ).toString();
    const interRestFontUrl = new URL('/fonts/inter-rest.woff2', window.location.origin).toString();
    const logoDataUri =
      showBusiness && businessImageUrl ? await logoAsDataUri(businessImageUrl) : null;
    const businessMark = showBusiness
      ? logoDataUri
        ? `<image href="${escapeSvg(logoDataUri)}" x="444" y="138" width="40" height="40" preserveAspectRatio="xMidYMid slice"/>`
        : `<circle cx="464" cy="158" r="20" fill="#0f172a"/><text x="464" y="165" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="17" font-weight="700">${escapeSvg(initials)}</text>`
      : '';
    const businessLabel = showBusiness ? businessName : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <style>@font-face{font-family:'Wise Sans';src:url('${escapeSvg(wiseFontUrl)}') format('woff2');font-weight:900}@font-face{font-family:Inter;src:url('${escapeSvg(interFontUrl)}') format('woff2')}@font-face{font-family:Inter;src:url('${escapeSvg(interExtFontUrl)}') format('woff2');unicode-range:U+00A1-00FF,U+0131,U+0152-0153,U+02B0-02FF}@font-face{font-family:Inter;src:url('${escapeSvg(interRestFontUrl)}') format('woff2');unicode-range:U+0100-017F}text{font-family:Inter,Arial,sans-serif}.amount{font-family:'Wise Sans','Arial Black',sans-serif}</style>
      <rect width="1200" height="630" rx="42" fill="${background}"/>
      <circle cx="105" cy="96" r="38" fill="#ffffff" opacity=".16"/><circle cx="1100" cy="532" r="80" fill="#ffffff" opacity=".12"/>
      <rect x="100" y="112" width="1000" height="406" rx="34" fill="#ffffff"/>
      <text x="600" y="254" text-anchor="middle" fill="#475569" font-size="32">${escapeSvg(t('pages.payments.paymentReceived'))}</text>
      <text class="amount" x="600" y="370" text-anchor="middle" fill="${foreground}" font-size="94" font-weight="900">${escapeSvg(amount)}</text>
      ${businessMark}
      <text x="${showBusiness ? '496' : '600'}" y="167" text-anchor="${showBusiness ? 'start' : 'middle'}" fill="#334155" font-family="Arial, sans-serif" font-size="28">${escapeSvg(businessLabel)}</text>
      <image href="${escapeSvg(hakedeMarkUrl)}" x="524" y="453" width="30" height="30"/>
      <line x1="562" y1="458" x2="562" y2="480" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="578" cy="469" r="7" fill="#059669"/>
      <text x="592" y="476" fill="#334155" font-family="Arial, sans-serif" font-size="18">${escapeSvg(t('pages.payments.verified'))}</text>
    </svg>`;
    const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      await Promise.all([
        document.fonts.load('900 94px "Wise Sans"'),
        document.fonts.load('400 32px Inter')
      ]);
      const image = await imageFromUrl(svgUrl);
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not render payment card');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pngUrl = URL.createObjectURL(await canvasPngBlob(canvas));
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = 'hakede-card.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(pngUrl), 0);
      toast.success(t('pages.payments.shareDownloaded'));
    } catch {
      toast.error(t('pages.payments.shareFailed'));
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  async function shareCard() {
    const text = t('pages.payments.shareMessage', { amount });
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: t('pages.payments.shareOnSocial'), text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success(t('pages.payments.shareCopied'));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        toast.error(t('pages.payments.shareFailed'));
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='gap-5 p-5 sm:max-w-md' showCloseButton>
        <DialogHeader className='pr-8'>
          <div className='mb-1 flex size-10 items-center justify-center rounded-full bg-muted text-foreground'>
            <Icons.share className='size-5' />
          </div>
          <DialogTitle>{t('pages.payments.shareOnSocial')}</DialogTitle>
          <DialogDescription>{t('pages.payments.shareDescription')}</DialogDescription>
        </DialogHeader>

        <div className='space-y-3'>
          <div
            className='flex border-b'
            role='tablist'
            aria-label={t('pages.payments.shareThemes')}
          >
            {(['ocean', 'citrus'] as const).map((item) => (
              <button
                key={item}
                type='button'
                role='tab'
                aria-selected={theme === item}
                className={cn(
                  'border-b-2 px-4 py-2 text-xs font-medium transition-colors',
                  theme === item
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
                onClick={() => setTheme(item)}
              >
                {t(`pages.payments.shareTheme${item === 'ocean' ? 'Ocean' : 'Citrus'}`)}
              </button>
            ))}
          </div>

          <div className={cn('relative overflow-hidden rounded-xl p-4 sm:p-5', themeClasses)}>
            <div className='absolute -top-8 -right-8 size-28 rounded-full bg-white/15' />
            <div className='absolute -bottom-10 -left-6 size-24 rounded-full bg-white/12' />
            <div
              className={cn(
                'payment-share-card relative rounded-2xl bg-white px-5 pb-9 text-center text-slate-950 shadow-sm',
                showBusiness ? 'pt-14' : 'pt-9'
              )}
            >
              {showBusiness && (
                <p className='absolute top-5 left-1/2 inline-flex max-w-[calc(100%-2.5rem)] -translate-x-1/2 items-center gap-2 text-xs font-semibold text-slate-800'>
                  {businessImageUrl ? (
                    <Image
                      src={businessImageUrl}
                      alt=''
                      width={24}
                      height={24}
                      className='size-6 shrink-0 rounded-full object-cover'
                    />
                  ) : (
                    <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground'>
                      {initials}
                    </span>
                  )}
                  <span className='truncate'>{businessName}</span>
                </p>
              )}
              <p className='text-sm tracking-wide text-slate-600'>
                {t('pages.payments.paymentReceived')}
              </p>
              <p className='payment-share-card__amount mt-3 text-4xl font-black tracking-tight sm:text-5xl'>
                {amount}
              </p>
              <p className='mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600'>
                <Image
                  src='/brand/favicon-mark-navy.svg'
                  alt='Hakede'
                  width={20}
                  height={20}
                  className='size-5'
                />
                <span aria-hidden='true' className='h-4 w-px bg-slate-300' />
                <Icons.circleCheck className='size-3.5 text-emerald-600' />
                {t('pages.payments.verified')}
              </p>
            </div>
          </div>

          <label className='flex cursor-pointer items-center justify-center gap-2 text-sm font-medium'>
            <Checkbox
              checked={includeBusiness}
              onCheckedChange={(checked) => setIncludeBusiness(checked === true)}
            />
            {t('pages.payments.includeBusiness')}
          </label>
        </div>

        <div className='flex justify-center gap-2'>
          <Button type='button' variant='secondary' size='sm' onClick={() => void downloadCard()}>
            <Icons.download />
            {t('pages.payments.download')}
          </Button>
          <Button type='button' variant='secondary' size='sm' onClick={() => void shareCard()}>
            <Icons.share />
            {t('pages.payments.share')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
