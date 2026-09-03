import { z } from 'zod';
import {
  onboardingCountryOptions,
  onboardingProductCategoryValues,
  onboardingReferralSourceValues
} from '@/features/auth/constants/onboarding-options';
import type { TranslationValues } from '@/i18n';

type Translate = (key: string, values?: TranslationValues) => string;

const countryCodes = onboardingCountryOptions.map((option) => option.code);

export interface OnboardingFormValues {
  firstName: string;
  lastName: string;
  businessName: string;
  websiteUrl: string;
  productCategory: string;
  countryCode: string;
  referralSource: string;
  acceptedLegal: boolean;
}

export function createOnboardingSchema(t: Translate) {
  return z.object({
    firstName: z.string().trim().min(1, t('onboarding.validation.firstNameRequired')),
    lastName: z.string().trim().min(1, t('onboarding.validation.lastNameRequired')),
    businessName: z.string().trim().min(1, t('onboarding.validation.businessNameRequired')),
    websiteUrl: z
      .string()
      .trim()
      .min(1, t('onboarding.validation.websiteUrlRequired'))
      .url(t('onboarding.validation.websiteUrlInvalid')),
    productCategory: z
      .string()
      .refine(
        (value) =>
          onboardingProductCategoryValues.includes(
            value as (typeof onboardingProductCategoryValues)[number]
          ),
        {
          message: t('onboarding.validation.productCategoryRequired')
        }
      ),
    countryCode: z
      .string()
      .trim()
      .refine((value) => countryCodes.includes(value as (typeof countryCodes)[number]), {
        message: t('onboarding.validation.countryRequired')
      }),
    referralSource: z
      .string()
      .refine(
        (value) =>
          onboardingReferralSourceValues.includes(
            value as (typeof onboardingReferralSourceValues)[number]
          ),
        {
          message: t('onboarding.validation.referralSourceRequired')
        }
      ),
    acceptedLegal: z.boolean().refine((value) => value, {
      message: t('onboarding.validation.legalConsentRequired')
    })
  });
}

export const onboardingSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  businessName: z.string().trim().min(1, 'Business name is required'),
  websiteUrl: z
    .string()
    .trim()
    .min(1, 'Website URL is required')
    .url('Please enter a valid website URL'),
  productCategory: z
    .string()
    .refine(
      (value) =>
        onboardingProductCategoryValues.includes(
          value as (typeof onboardingProductCategoryValues)[number]
        ),
      'Product category is required'
    ),
  countryCode: z
    .string()
    .trim()
    .refine(
      (value) => countryCodes.includes(value as (typeof countryCodes)[number]),
      'Country is required'
    ),
  referralSource: z
    .string()
    .refine(
      (value) =>
        onboardingReferralSourceValues.includes(
          value as (typeof onboardingReferralSourceValues)[number]
        ),
      'Referral source is required'
    ),
  acceptedLegal: z.boolean().refine((value) => value, 'Legal consent is required')
});

export type OnboardingSchemaValues = z.infer<typeof onboardingSchema>;
