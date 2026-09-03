import { en } from './en';
import { tr } from './tr';
import { DEFAULT_LOCALE, type Locale } from './config';

type DeepMessage<T> = T extends string ? string : { [K in keyof T]: DeepMessage<T[K]> };

export type Messages = DeepMessage<typeof en>;
export type TranslationValues = Record<string, string | number>;

export const dictionaries: Record<Locale, Messages> = {
  en,
  tr
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}
