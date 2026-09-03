export const verificationCaseStatuses = [
  'draft',
  'pending',
  'changes_requested',
  'approved',
  'rejected',
  'withdrawn',
  'superseded',
  'disabled'
] as const;

export type VerificationCaseStatus = (typeof verificationCaseStatuses)[number];

/**
 * A merchant can submit only before review, after requested changes, or after
 * explicitly withdrawing the previous submission.
 */
export function canSubmitVerification(status: VerificationCaseStatus | null | undefined) {
  return !status || status === 'draft' || status === 'changes_requested' || status === 'withdrawn';
}

export function canStartIdentityVerification(
  productInformationStatus: VerificationCaseStatus | null | undefined
) {
  return productInformationStatus === 'approved' || productInformationStatus === 'disabled';
}

export function canStartBankVerification(
  identityStatus: VerificationCaseStatus | null | undefined
) {
  return identityStatus === 'approved' || identityStatus === 'disabled';
}

export function canStartBusinessVerification(
  identityStatus: VerificationCaseStatus | null | undefined
) {
  return identityStatus === 'approved' || identityStatus === 'disabled';
}
