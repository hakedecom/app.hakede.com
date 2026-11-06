const PAYMENT_FAILURE_CODES = new Set([
  'AUTHENTICATION_FAILURE',
  'AUTHENTICATION_REQUIRED',
  'AUTHENTICATION_TIMEOUT',
  'CARD_DECLINED',
  'CARD_NOT_ACTIVATED',
  'CARD_VELOCITY_EXCEEDED',
  'CUSTOMER_CANCELLED',
  'DO_NOT_HONOR',
  'EXPIRED_CARD',
  'FRAUDULENT',
  'GENERIC_DECLINE',
  'INCORRECT_CVC',
  'INCORRECT_NUMBER',
  'INSUFFICIENT_FUNDS',
  'INVALID_ACCOUNT',
  'INVALID_AMOUNT',
  'INVALID_CARD_NUMBER',
  'INVALID_CARD_OWNER',
  'INVALID_CVC',
  'INVALID_EXPIRY_YEAR',
  'INVALID_PIN',
  'INVALID_REQUEST',
  'INVALID_UPI_ID',
  'LIMIT_EXCEEDED',
  'LIVE_MODE_TEST_CARD',
  'LOST_CARD',
  'MANDATE_INVALID',
  'MANDATE_REQUIRED',
  'MANDATE_REQUIRED_SYSTEM',
  'NETWORK_ERROR',
  'NETWORK_TIMEOUT',
  'ORDER_ALREADY_EXISTS',
  'ORDER_CREATION_FAILED',
  'PAYMENT_METHOD_PROVIDER_DECLINED',
  'PAYMENT_METHOD_UNSUPPORTED',
  'PICKUP_CARD',
  'PROCESSING_ERROR',
  'PROVIDER_UNSUPPORTED',
  'REENTER_TRANSACTION',
  'REVOCATION_OF_AUTHORIZATION',
  'STOLEN_CARD',
  'SUBSCRIPTION_NOT_ACTIVE',
  'TRANSACTION_NOT_ALLOWED',
  'TRANSACTION_NOT_APPROVED',
  'TRY_AGAIN_LATER',
  'UNKNOWN_ERROR'
]);

export function getPaymentFailureDetails(
  errorCode: string,
  t: (key: string) => string
): { description: string; recommendedAction: string } | null {
  const normalizedCode = errorCode.trim().toUpperCase();
  if (!PAYMENT_FAILURE_CODES.has(normalizedCode)) return null;

  const key = `pages.payments.failureReasons.${normalizedCode}`;
  return {
    description: t(`${key}.description`),
    recommendedAction: t(`${key}.recommendedAction`)
  };
}
