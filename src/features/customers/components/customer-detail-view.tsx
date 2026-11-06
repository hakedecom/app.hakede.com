'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Customer } from '../api/types';
import { CustomerPhoneInput } from './customer-phone-input';
import { CustomerPaymentsHistory } from './customer-payments-history';
import { CustomerWallets } from './customer-wallets';

export function CustomerDetailView({
  customer: initialCustomer,
  labels
}: {
  customer: Customer;
  labels: Record<string, string>;
}) {
  const [customer, setCustomer] = useState(initialCustomer);
  const [activeTab, setActiveTab] = useState('transactions');
  const [panel, setPanel] = useState<'edit' | 'invite' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState(initialCustomer.name ?? '');
  const [email, setEmail] = useState(initialCustomer.email ?? '');
  const [phone, setPhone] = useState(initialCustomer.phoneNumber ?? '');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const copyMeta = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const box = target.closest('span.rounded-lg.bg-muted');
      if (!box || !box.textContent) return;
      if (/created|oluşturulma/i.test(box.textContent)) return;
      const customerId = box.textContent.match(/cus_[A-Za-z0-9]+/)?.[0] ?? box.textContent.trim();
      void navigator.clipboard?.writeText(customerId);
      box.classList.add('text-emerald-600', "after:content-['✓']", 'after:ml-2');
      window.setTimeout(() => {
        box.classList.remove(
          'text-emerald-600',
          "after:content-['✓']",
          'after:ml-2',
          'cursor-copy'
        );
      }, 1200);
    };
    document.addEventListener('click', copyMeta);
    document.querySelectorAll('span.rounded-lg.bg-muted').forEach((box) => {
      if (!/created|oluşturulma/i.test(box.textContent ?? ''))
        box.classList.add('cursor-pointer', 'transition-colors', 'hover:bg-accent');
    });
    return () => document.removeEventListener('click', copyMeta);
  }, [customer]);
  useEffect(() => {
    const dateBoxes = Array.from(document.querySelectorAll('span.rounded-lg.bg-muted')).filter(
      (box) => /created|oluşturulma/i.test(box.textContent ?? '')
    );
    const dateTriggers = dateBoxes.map((box) => {
      const text = box.textContent ?? '';
      const separator = text.indexOf(':');
      const prefix = separator >= 0 ? text.slice(0, separator + 1) : '';
      const dateText = separator >= 0 ? text.slice(separator + 1).trim() : text;
      box.textContent = `${prefix} `;
      const trigger = document.createElement('span');
      trigger.className = 'cursor-help underline decoration-dotted underline-offset-2';
      trigger.textContent = dateText;
      box.appendChild(trigger);
      return trigger;
    });
    const showDate = (event: Event) => {
      const box = event.currentTarget as HTMLElement;
      if (box.querySelector('[data-date-tooltip]')) return;
      const value = customer.createdAt;
      const date = new Date(value);
      const dateLocale = document.documentElement.lang?.startsWith('tr') ? 'tr-TR' : 'en-US';
      const seconds = Math.round((date.getTime() - Date.now()) / 1000);
      const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['year', 31536000],
        ['month', 2592000],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
        ['second', 1]
      ];
      const [unit, divisor] = units.find(([, size]) => Math.abs(seconds) >= size) ?? units.at(-1)!;
      const relative = new Intl.RelativeTimeFormat(
        document.documentElement.lang?.startsWith('tr') ? 'tr' : 'en',
        { numeric: 'auto' }
      ).format(Math.round(seconds / divisor), unit);
      const tooltip = document.createElement('div');
      tooltip.setAttribute('data-date-tooltip', 'true');
      tooltip.className =
        'absolute bottom-full left-1/2 z-50 mb-2 w-76 -translate-x-1/2 rounded-lg border bg-card p-4 text-xs shadow-lg';
      tooltip.innerHTML = `<div class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-3"><span class="text-muted-foreground">${labels.timezone}:</span><span>${date.toLocaleString(dateLocale, { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' })}</span><span class="text-muted-foreground">${labels.utc}:</span><span>${date.toLocaleString(dateLocale, { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' })}</span><span class="text-muted-foreground">${labels.relative}:</span><span>${relative}</span><span class="text-muted-foreground">${labels.timestamp}:</span><span>${Math.floor(date.getTime() / 1000)}</span></div>`;
      box.classList.add('relative');
      box.appendChild(tooltip);
    };
    const hideDate = (event: Event) =>
      (event.currentTarget as HTMLElement).querySelector('[data-date-tooltip]')?.remove();
    dateTriggers.forEach((trigger) => {
      trigger.addEventListener('mouseenter', showDate);
      trigger.addEventListener('mouseleave', hideDate);
    });
    return () =>
      dateTriggers.forEach((trigger) => {
        trigger.removeEventListener('mouseenter', showDate);
        trigger.removeEventListener('mouseleave', hideDate);
      });
  }, [customer.createdAt]);
  useEffect(() => {
    const boxes = Array.from(document.querySelectorAll('span.rounded-lg.bg-muted')).filter(
      (box) => !/created|oluşturulma/i.test(box.textContent ?? '')
    );
    const show = (event: Event) => {
      const box = event.currentTarget as HTMLElement;
      box.classList.remove("hover:after:content-['â–£']", 'hover:after:ml-2');
      if (box.querySelector('[data-copy-icon]')) return;
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('data-copy-icon', 'true');
      icon.setAttribute('viewBox', '0 0 256 256');
      icon.setAttribute('aria-hidden', 'true');
      icon.classList.add(
        'ml-2',
        'inline-block',
        'h-3.5',
        'w-0',
        'text-text-secondary',
        'opacity-0',
        'transition-all',
        'duration-200'
      );
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('fill', 'currentColor');
      path.setAttribute(
        'd',
        'M184 64H40a8 8 0 0 0-8 8v144a8 8 0 0 0 8 8h144a8 8 0 0 0 8-8V72a8 8 0 0 0-8-8Zm-8 144H48V80h128Zm48-168v144a8 8 0 0 1-16 0V48H72a8 8 0 0 1 0-16h144a8 8 0 0 1 8 8Z'
      );
      icon.appendChild(path);
      box.appendChild(icon);
      requestAnimationFrame(() => icon.classList.add('w-3.5', 'opacity-100'));
    };
    const hide = (event: Event) => {
      const icon = (event.currentTarget as HTMLElement).querySelector('[data-copy-icon]');
      if (icon) {
        icon.classList.remove('w-3.5', 'opacity-100');
        icon.classList.add('w-0', 'opacity-0');
        window.setTimeout(() => icon.remove(), 200);
      }
    };
    const check = (event: Event) => {
      const box = event.currentTarget as HTMLElement;
      box.querySelector('[data-copy-icon]')?.remove();
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('data-copy-icon', 'true');
      icon.setAttribute('viewBox', '0 0 256 256');
      icon.classList.add('ml-2', 'inline-block', 'h-3.5', 'w-3.5', 'text-emerald-600');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('fill', 'currentColor');
      path.setAttribute(
        'd',
        'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z'
      );
      icon.appendChild(path);
      box.appendChild(icon);
      window.setTimeout(() => icon.remove(), 1200);
    };
    boxes.forEach((box) => {
      box.addEventListener('mouseenter', show);
      box.addEventListener('mouseleave', hide);
      box.addEventListener('click', check);
    });
    return () =>
      boxes.forEach((box) => {
        box.removeEventListener('mouseenter', show);
        box.removeEventListener('mouseleave', hide);
        box.removeEventListener('click', check);
      });
  }, [customer]);
  useEffect(() => {
    if (panel === 'edit') {
      setName(customer.name ?? '');
      setEmail(customer.email ?? '');
      setPhone(customer.phoneNumber ?? '');
    }
  }, [panel, customer]);
  const tabs = [
    ['transactions', labels.transactions],
    ['wallets', labels.wallets],
    ['credits', labels.credits],
    ['entitlements', labels.entitlements],
    ['sentEmails', labels.sentEmails]
  ];
  async function saveCustomer() {
    setSaving(true);
    try {
      const phoneInput = document.querySelector(
        'input[inputmode="tel"]'
      ) as HTMLInputElement | null;
      const response = await fetch(`/api/customers/${encodeURIComponent(customer.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, phone_number: phoneInput?.value ?? phone })
      });
      if (!response.ok) throw new Error('customer update failed');
      setCustomer(await response.json());
      setPanel(null);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className='mx-auto w-full max-w-6xl space-y-6 px-6 py-8'>
      <div className='space-y-2'>
        <Link href='/customers' className='text-sm text-muted-foreground hover:underline'>
          ← {labels.back}
        </Link>
        <h1 className='text-2xl font-semibold'>{labels.title}</h1>
      </div>
      <section className='rounded-xl border bg-card p-5 shadow-sm'>
        <div className='flex flex-wrap items-start justify-between gap-4 border-b pb-4'>
          <h2 className='font-medium'>{customer.name ?? labels.unnamed}</h2>
          <div className='flex gap-2'>
            <button
              type='button'
              onClick={() => setPanel('edit')}
              className='cursor-pointer rounded-lg bg-muted px-4 py-2 text-sm'
            >
              {labels.edit}
            </button>
            <button
              type='button'
              onClick={() => setPanel('invite')}
              className='cursor-pointer rounded-lg bg-muted px-4 py-2 text-sm'
            >
              {labels.share}
            </button>
            <div className='relative'>
              <button
                type='button'
                onClick={() => setMenuOpen(!menuOpen)}
                className='cursor-pointer rounded-lg bg-muted px-3 py-2'
              >
                …
              </button>
              {menuOpen && (
                <button
                  type='button'
                  className='absolute right-0 z-10 mt-2 w-40 cursor-pointer rounded-lg border bg-card p-3 text-left text-sm text-destructive shadow-lg'
                >
                  {labels.block}
                </button>
              )}
            </div>
          </div>
        </div>
        <div className='space-y-3 py-4 text-sm text-muted-foreground'>
          <p>✉ {customer.email ?? '—'}</p>
          <p>☎ {customer.phoneNumber ?? '—'}</p>
        </div>
        <div className='flex flex-wrap gap-2 text-xs text-muted-foreground'>
          <span className='rounded-lg bg-muted px-3 py-2'>
            {labels.id}: {customer.id}
          </span>
          <span className='rounded-lg bg-muted px-3 py-2'>
            {labels.created}: {new Date(customer.createdAt).toLocaleDateString()}
          </span>
        </div>
      </section>
      <nav className='flex gap-6 overflow-x-auto border-b text-sm text-muted-foreground'>
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type='button'
            onClick={() => setActiveTab(key)}
            className={`cursor-pointer whitespace-nowrap border-b-2 px-1 pb-3 ${activeTab === key ? 'border-primary text-foreground' : 'border-transparent'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      {activeTab === 'transactions' ? (
        <CustomerPaymentsHistory customerId={customer.id} />
      ) : activeTab === 'wallets' ? (
        <CustomerWallets customerId={customer.id} />
      ) : (
        <div className='rounded-xl border p-12 text-center text-sm text-muted-foreground'>
          {labels.noData}
        </div>
      )}
      {panel && (
        <div
          className='fixed inset-0 z-50 flex justify-end bg-black/40'
          onClick={() => setPanel(null)}
        >
          <aside
            className='flex h-full w-full max-w-md flex-col bg-card shadow-xl'
            onClick={(event) => event.stopPropagation()}
          >
            <header className='flex items-start justify-between border-b px-6 py-4'>
              <div>
                <h2 className='font-semibold'>
                  {panel === 'edit' ? labels.editTitle : labels.inviteTitle}
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {panel === 'edit' ? labels.editDescription : labels.inviteDescription}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setPanel(null)}
                className='cursor-pointer rounded-lg bg-muted px-2 py-1'
              >
                ×
              </button>
            </header>
            {panel === 'edit' ? (
              <div className='flex-1 space-y-6 overflow-y-auto px-6 py-6'>
                <label className='grid gap-2 text-sm font-medium'>
                  {labels.name} *
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className='rounded-lg border px-3 py-2.5 font-normal focus:ring-2 focus:ring-primary'
                  />
                </label>
                <label className='grid gap-1 text-sm font-medium'>
                  {labels.email}
                  <span className='text-xs font-normal text-muted-foreground'>
                    Used for customer portal sign-in.
                  </span>
                  <input
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className='mt-1 rounded-lg border px-3 py-2.5 font-normal focus:ring-2 focus:ring-primary'
                  />
                </label>
                <label className='grid gap-1 text-sm font-medium'>
                  {labels.phone}
                  <span className='text-xs font-normal text-muted-foreground'>
                    Pick the country, then enter the number.
                  </span>
                  <CustomerPhoneInput value={phone} searchPlaceholder='Search country or code...' />
                </label>
              </div>
            ) : (
              <div className='flex-1 space-y-4 px-6 py-6'>
                <p className='text-sm text-muted-foreground'>{labels.inviteDescription}</p>
                <input
                  readOnly
                  value={`${window.location.origin}/customers/${customer.id}`}
                  className='w-full rounded-lg border bg-muted px-3 py-2 text-sm'
                />
              </div>
            )}
            <footer className='flex gap-3 border-t px-6 py-4'>
              <button
                type='button'
                onClick={() => setPanel(null)}
                className='flex-1 cursor-pointer rounded-lg bg-muted px-4 py-2 text-sm'
              >
                {labels.cancel ?? 'Cancel'}
              </button>
              {panel === 'edit' && (
                <button
                  type='button'
                  disabled={saving}
                  onClick={saveCustomer}
                  className='flex-1 cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60'
                >
                  {saving ? 'Saving...' : labels.save}
                </button>
              )}
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}
