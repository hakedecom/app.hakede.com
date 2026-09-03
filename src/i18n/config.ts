export const LOCALE_COOKIE_NAME = 'hakede_locale';
export const DEFAULT_LOCALE = 'en';

export const localeOptions = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    flagCode: '1f1fa-1f1f8'
  },
  {
    code: 'tr',
    label: 'Turkish',
    nativeLabel: 'Türkçe',
    flagCode: '1f1f9-1f1f7'
  }
] as const;

export type Locale = (typeof localeOptions)[number]['code'];
export type LocaleOption = (typeof localeOptions)[number];

export function isLocale(value: string): value is Locale {
  return localeOptions.some((locale) => locale.code === value);
}

export function getLocaleOption(locale: Locale): LocaleOption {
  return localeOptions.find((option) => option.code === locale) ?? localeOptions[0];
}

export function getFlagUrl(flagCode: string): string {
  return `https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${flagCode}.svg`;
}
