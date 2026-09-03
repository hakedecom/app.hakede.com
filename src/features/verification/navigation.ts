const requiredVerificationTypes = {
  individual: ['product_information', 'identity', 'bank'],
  'registered-business': ['product_information', 'identity', 'business', 'bank']
} as const;

type VerificationCaseSummary = { type: string | null; status: string | null };

/**
 * The navigation only needs the compact verification_cases read model, never
 * submission or document tables. Missing cases deliberately keep the link visible.
 */
export function shouldShowVerificationNavigation(
  businessType: string | null,
  verificationCases: readonly VerificationCaseSummary[]
) {
  if (businessType !== 'individual' && businessType !== 'registered-business') return true;

  const statusesByType = new Map(
    verificationCases.map((verificationCase) => [verificationCase.type, verificationCase.status])
  );

  return requiredVerificationTypes[businessType].some((type) => {
    const status = statusesByType.get(type);
    return status !== 'approved' && status !== 'disabled';
  });
}
