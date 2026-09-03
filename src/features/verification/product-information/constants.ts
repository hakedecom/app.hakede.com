export const productCategoryValues = [
  'saas',
  'education',
  'services',
  'financial',
  'physical',
  'gaming',
  'marketplace',
  'other'
] as const;

export const fulfilmentValues = ['instant', 'email', 'manual', 'subscription'] as const;
export const riskFlagValues = [
  'crypto',
  'health',
  'regulatedServices',
  'adult',
  'gambling',
  'prohibited',
  'none'
] as const;
export const integrationValues = ['paymentLinks', 'embeddedCheckout', 'api', 'undecided'] as const;
export const acquisitionValues = ['seo', 'social', 'ads', 'email', 'other'] as const;
export const deliveryModelValues = ['digital', 'service', 'physical', 'hybrid'] as const;
export const productStageValues = ['idea', 'mvp', 'beta', 'live', 'scaling'] as const;
