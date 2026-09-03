import { z } from 'zod';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

export const turkeyProvinces = [
  'Adana',
  'Adıyaman',
  'Afyonkarahisar',
  'Ağrı',
  'Amasya',
  'Ankara',
  'Antalya',
  'Artvin',
  'Aydın',
  'Balıkesir',
  'Bilecik',
  'Bingöl',
  'Bitlis',
  'Bolu',
  'Burdur',
  'Bursa',
  'Çanakkale',
  'Çankırı',
  'Çorum',
  'Denizli',
  'Diyarbakır',
  'Edirne',
  'Elazığ',
  'Erzincan',
  'Erzurum',
  'Eskişehir',
  'Gaziantep',
  'Giresun',
  'Gümüşhane',
  'Hakkari',
  'Hatay',
  'Isparta',
  'Mersin',
  'İstanbul',
  'İzmir',
  'Kars',
  'Kastamonu',
  'Kayseri',
  'Kırklareli',
  'Kırşehir',
  'Kocaeli',
  'Konya',
  'Kütahya',
  'Malatya',
  'Manisa',
  'Kahramanmaraş',
  'Mardin',
  'Muğla',
  'Muş',
  'Nevşehir',
  'Niğde',
  'Ordu',
  'Rize',
  'Sakarya',
  'Samsun',
  'Siirt',
  'Sinop',
  'Sivas',
  'Tekirdağ',
  'Tokat',
  'Trabzon',
  'Tunceli',
  'Şanlıurfa',
  'Uşak',
  'Van',
  'Yozgat',
  'Zonguldak',
  'Aksaray',
  'Bayburt',
  'Karaman',
  'Kırıkkale',
  'Batman',
  'Şırnak',
  'Bartın',
  'Ardahan',
  'Iğdır',
  'Yalova',
  'Karabük',
  'Kilis',
  'Osmaniye',
  'Düzce'
] as const;

const ibanPattern = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;
const bicPattern = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

export function normalizePhoneNumber(value: string) {
  return value.replace(/[\s().-]/g, '');
}

export function isValidInternationalPhone(value: string, countryCode?: string) {
  const phoneNumber = parsePhoneNumberFromString(normalizePhoneNumber(value));
  return phoneNumber?.isValid() === true && (!countryCode || phoneNumber.country === countryCode);
}

export function isValidIban(value: string) {
  const cleaned = value.replace(/\s+/g, '').toUpperCase();
  if (!ibanPattern.test(cleaned)) return false;

  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  const expanded = rearranged.replace(/[A-Z]/g, (character) =>
    String(character.charCodeAt(0) - 55)
  );
  let remainder = 0;

  for (const character of expanded) {
    remainder = (remainder * 10 + Number.parseInt(character, 10)) % 97;
  }

  return remainder === 1;
}

export const bankVerificationSubmissionSchema = z
  .object({
    phoneCountryCode: z.string().regex(/^[A-Z]{2}$/),
    phoneE164: z
      .string()
      .transform(normalizePhoneNumber)
      .pipe(z.string().refine(isValidInternationalPhone, 'invalid_phone')),
    registeredAddressCountry: z.literal('TR'),
    registeredAddressLine1: z.string().trim().min(3).max(255),
    registeredAddressCity: z.string().trim().min(2).max(100),
    registeredAddressState: z
      .union([z.literal(''), z.enum(turkeyProvinces)])
      .refine((value) => value !== '', 'invalid_province'),
    registeredAddressPostalCode: z.string().trim().min(3).max(20),
    bankAccountCountry: z.literal('TR'),
    payoutCurrency: z.enum(['try', 'eur', 'usd']),
    transferMethod: z.literal('local'),
    accountHolderName: z.string().trim().min(2).max(200),
    iban: z
      .string()
      .transform((value) => value.replace(/\s+/g, '').toUpperCase())
      .pipe(z.string().refine(isValidIban, 'invalid_iban')),
    swiftBic: z
      .string()
      .transform((value) => value.replace(/\s/g, '').toUpperCase())
      .pipe(z.string().regex(bicPattern, 'invalid_bic'))
      .optional()
      .or(z.literal('')),
    bankAddressCountry: z.literal('TR'),
    bankAddressLine1: z.string().trim().min(3).max(255),
    bankCity: z.string().trim().min(2).max(100),
    bankState: z
      .union([z.literal(''), z.enum(turkeyProvinces)])
      .refine((value) => value !== '', 'invalid_province'),
    bankPostalCode: z.string().trim().min(3).max(20)
  })
  .superRefine((value, context) => {
    const phone = parsePhoneNumberFromString(value.phoneE164);
    if (
      !isValidInternationalPhone(value.phoneE164, value.phoneCountryCode) ||
      phone?.country !== value.phoneCountryCode
    ) {
      context.addIssue({
        code: 'custom',
        path: ['phoneE164'],
        message: 'phone_country_mismatch'
      });
    }
  });

export type BankVerificationDraft = z.input<typeof bankVerificationSubmissionSchema>;
export type BankVerificationSubmission = z.output<typeof bankVerificationSubmissionSchema>;
