'use client';

import { useEffect, useMemo, useState } from 'react';
import { CountryFlag } from '@/components/country-flag';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode
} from 'libphonenumber-js/max';

export function CustomerPhoneInput({
  value,
  searchPlaceholder,
  onChange
}: {
  value: string;
  searchPlaceholder: string;
  onChange?: (value: string) => void;
}) {
  const parsed = parsePhoneNumberFromString(value);
  const initialCountry = getCountries()
    .map((code) => ({ code, dial: `+${getCountryCallingCode(code)}` }))
    .filter((item) => value.trim().startsWith(item.dial))
    .sort((a, b) => b.dial.length - a.dial.length)[0]?.code;
  const [country, setCountry] = useState<CountryCode>(initialCountry ?? parsed?.country ?? 'TR');
  const initialDial = initialCountry
    ? `+${getCountryCallingCode(initialCountry)}`
    : parsed?.country
      ? `+${getCountryCallingCode(parsed.country)}`
      : '+90';
  const [number, setNumber] = useState(
    value.trim().startsWith(initialDial)
      ? value.trim().slice(initialDial.length).trimStart()
      : value
  );
  const [open, setOpen] = useState(false);
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    return getCountries()
      .map((code) => ({
        code,
        name: names.of(code) ?? code,
        dial: `+${getCountryCallingCode(code)}`
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);
  const dial = `+${getCountryCallingCode(country)}`;
  useEffect(() => {
    const nextCountry = countries.find((item) => value.trim().startsWith(item.dial))?.code;
    const nextDial = nextCountry ? `+${getCountryCallingCode(nextCountry)}` : dial;
    if (nextCountry) setCountry(nextCountry);
    setNumber(
      value.trim().startsWith(nextDial) ? value.trim().slice(nextDial.length).trimStart() : value
    );
  }, [value]);
  return (
    <div className='flex items-stretch'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type='button'
              variant='outline'
              className='h-10 cursor-pointer gap-2 rounded-r-none border-r-0 px-3'
            >
              <CountryFlag code={country} />
              <Icons.chevronDown className='size-3.5 text-muted-foreground' />
            </Button>
          }
        />
        <PopoverContent align='start' className='w-80 p-0'>
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>No country found.</CommandEmpty>
              {countries.map((item) => (
                <CommandItem
                  key={item.code}
                  value={`${item.name} ${item.code} ${item.dial}`}
                  onSelect={() => {
                    setCountry(item.code);
                    setOpen(false);
                  }}
                >
                  <CountryFlag code={item.code} />
                  <span className='flex-1'>{item.name}</span>
                  <span className='text-muted-foreground'>{item.dial}</span>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        value={`${dial} ${number}`}
        onFocus={(event) => {
          const input = event.currentTarget;
          if ((input.selectionStart ?? 0) <= dial.length)
            input.setSelectionRange(dial.length + 1, dial.length + 1);
        }}
        onChange={(event) => {
          const next = event.target.value.trim();
          if (next.startsWith('+')) {
            const match = countries
              .filter((item) => next.startsWith(item.dial))
              .sort((a, b) => b.dial.length - a.dial.length)[0];
            if (match) {
              setCountry(match.code);
              const nextNumber = next.slice(match.dial.length).trimStart();
              setNumber(nextNumber);
              onChange?.(`${match.dial} ${nextNumber}`.trim());
              return;
            }
          }
          const nextNumber = next.startsWith(dial)
            ? next.slice(dial.length).trimStart()
            : event.target.value;
          setNumber(nextNumber);
          onChange?.(`${dial} ${nextNumber}`.trim());
        }}
        inputMode='tel'
        className='h-10 rounded-l-none'
      />
    </div>
  );
}
