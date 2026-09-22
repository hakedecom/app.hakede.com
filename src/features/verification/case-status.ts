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
 * A merchant can submit before review, after requested changes or withdrawal,
 * and after an administrator invalidates the previous submission.
 */
export function canSubmitVerification(status: VerificationCaseStatus | null | undefined) {
  return (
    !status ||
    status === 'draft' ||
    status === 'changes_requested' ||
    status === 'withdrawn' ||
    status === 'disabled'
  );
}

export function canStartIdentityVerification(
  productInformationStatus: VerificationCaseStatus | null | undefined
) {
  return productInformationStatus === 'approved';
}

export function canStartBankVerification(
  identityStatus: VerificationCaseStatus | null | undefined
) {
  return identityStatus === 'approved';
}

export function canStartBusinessVerification(
  identityStatus: VerificationCaseStatus | null | undefined
) {
  return identityStatus === 'approved';
}
