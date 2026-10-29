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

export function isVerificationStepReady(status: VerificationCaseStatus | null | undefined) {
  return status === 'draft' || status === 'approved';
}

export function isVerificationStepLocked(status: VerificationCaseStatus | null | undefined) {
  return (
    status === 'disabled' ||
    status === 'pending' ||
    status === 'approved' ||
    status === 'rejected' ||
    status === 'superseded'
  );
}

export function isIdentityVerificationLocked(status: VerificationCaseStatus | null | undefined) {
  return status === 'draft' || isVerificationStepLocked(status);
}

export function isVerificationApproved(status: VerificationCaseStatus | null | undefined) {
  return status === 'approved';
}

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
  return isVerificationStepReady(productInformationStatus);
}

export function canStartBankVerification(
  identityStatus: VerificationCaseStatus | null | undefined,
  businessStatus?: VerificationCaseStatus | null
) {
  return (
    isVerificationStepReady(identityStatus) &&
    (businessStatus === undefined || isVerificationStepReady(businessStatus))
  );
}

export function canStartBusinessVerification(
  identityStatus: VerificationCaseStatus | null | undefined
) {
  return isVerificationStepReady(identityStatus);
}
