export const onboardingProductCategoryValues = [
  'saas-ai-digital-products',
  'education-technology',
  'services',
  'financial-services',
  'physical-products',
  'gaming',
  'marketplace',
  'other'
] as const;

export const onboardingReferralSourceValues = [
  'twitter-x',
  'linkedin',
  'reddit',
  'google-search',
  'chatgpt',
  'perplexity',
  'youtube',
  'instagram',
  'tiktok',
  'rednote',
  'friend-referral'
] as const;

export const businessTypeValues = ['individual', 'registered-business'] as const;

export const onboardingCountryOptions = [
  { code: 'US' },
  { code: 'TR' },
  { code: 'GB' },
  { code: 'DE' },
  { code: 'FR' },
  { code: 'ES' },
  { code: 'IT' },
  { code: 'NL' },
  { code: 'BE' },
  { code: 'CH' },
  { code: 'AT' },
  { code: 'PL' },
  { code: 'RO' },
  { code: 'BG' },
  { code: 'GR' },
  { code: 'SE' },
  { code: 'NO' },
  { code: 'DK' },
  { code: 'FI' },
  { code: 'IE' },
  { code: 'PT' },
  { code: 'AE' },
  { code: 'SA' },
  { code: 'EG' },
  { code: 'MA' },
  { code: 'CA' },
  { code: 'MX' },
  { code: 'BR' },
  { code: 'AR' },
  { code: 'CL' },
  { code: 'AU' },
  { code: 'NZ' },
  { code: 'IN' },
  { code: 'PK' },
  { code: 'ID' },
  { code: 'MY' },
  { code: 'SG' },
  { code: 'TH' },
  { code: 'VN' },
  { code: 'PH' },
  { code: 'JP' },
  { code: 'KR' },
  { code: 'CN' },
  { code: 'HK' },
  { code: 'TW' },
  { code: 'ZA' }
] as const;

export type OnboardingProductCategory = (typeof onboardingProductCategoryValues)[number];
export type OnboardingReferralSource = (typeof onboardingReferralSourceValues)[number];
export type OnboardingCountryCode = (typeof onboardingCountryOptions)[number]['code'];
export type BusinessType = (typeof businessTypeValues)[number];
