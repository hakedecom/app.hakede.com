export const RECOVERY_GROUPS = [
  'paymentFailed',
  'checkoutIncomplete',
  'subscriptionOnHold',
  'subscriptionCancelled'
] as const;

export type RecoveryGroup = (typeof RECOVERY_GROUPS)[number];

export interface RecoveryEmailSettings {
  id: string;
  group: RecoveryGroup;
  delayHours: number;
  enabled: boolean;
  replyTo: string;
  subject: string;
  body: string;
}

export interface RecoverySettings {
  abandonedCartEnabled: boolean;
  dunningEnabled: boolean;
  paymentRetriesEnabled: boolean;
  discountEnabled: boolean;
  discountPercentage: number;
  discountValidDays: number;
  recoveryWindowDays: number;
  emails: RecoveryEmailSettings[];
}
