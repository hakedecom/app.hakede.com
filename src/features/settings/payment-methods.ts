export const PAYMENT_METHODS = [
  {
    id: 'ach_direct_debit',
    name: 'ACH Direct Debit',
    type: 'bankDebit',
    regions: ['us']
  },
  {
    id: 'afterpay_clearpay',
    name: 'Afterpay / Clearpay',
    type: 'bnpl',
    regions: ['us', 'uk', 'au', 'nz', 'ca'],
    logo: '/payment-methods/afterpay.svg'
  },
  {
    id: 'amazon_pay',
    name: 'Amazon Pay',
    type: 'wallet',
    regions: ['us', 'eu', 'jp'],
    logo: '/payment-methods/amazonpay.svg'
  },
  {
    id: 'apple_pay',
    name: 'Apple Pay',
    type: 'wallet',
    regions: ['global'],
    logo: '/payment-methods/applepay.svg'
  },
  {
    id: 'bancontact',
    name: 'Bancontact',
    type: 'card',
    regions: ['belgium'],
    logo: '/payment-methods/bancontact.svg'
  },
  {
    id: 'billie',
    name: 'Billie',
    type: 'bnpl',
    regions: ['germany', 'austria', 'sweden'],
    logo: '/payment-methods/billie.png'
  },
  {
    id: 'blik',
    name: 'BLIK',
    type: 'bankTransfer',
    regions: ['poland'],
    logo: '/payment-methods/blik.png'
  },
  {
    id: 'cash_app',
    name: 'Cash App',
    type: 'wallet',
    regions: ['us', 'uk'],
    logo: '/payment-methods/cashapp.svg'
  },
  { id: 'credit_card', name: 'Credit Card', type: 'card', regions: ['global'] },
  { id: 'debit_card', name: 'Debit Card', type: 'card', regions: ['global'] },
  { id: 'eps', name: 'EPS', type: 'bankTransfer', regions: ['austria'] },
  {
    id: 'google_pay',
    name: 'Google Pay',
    type: 'wallet',
    regions: ['global'],
    logo: '/payment-methods/googlepay.svg'
  },
  {
    id: 'ideal',
    name: 'iDEAL',
    type: 'bankTransfer',
    regions: ['netherlands'],
    logo: '/payment-methods/ideal.svg'
  },
  {
    id: 'kakao_pay',
    name: 'Kakao Pay',
    type: 'wallet',
    regions: ['southKorea'],
    logo: '/payment-methods/kakaopay.png'
  },
  {
    id: 'klarna',
    name: 'Klarna',
    type: 'bnpl',
    regions: ['us', 'eu', 'uk', 'au'],
    logo: '/payment-methods/klarna.svg'
  },
  { id: 'multibanco', name: 'Multibanco', type: 'bankTransfer', regions: ['portugal'] },
  {
    id: 'naver_pay',
    name: 'Naver Pay',
    type: 'wallet',
    regions: ['southKorea'],
    logo: '/payment-methods/naver.svg'
  },
  {
    id: 'payco',
    name: 'PAYCO',
    type: 'wallet',
    regions: ['southKorea'],
    logo: '/payment-methods/payco.png'
  },
  {
    id: 'pix',
    name: 'Pix',
    type: 'bankTransfer',
    regions: ['brazil'],
    logo: '/payment-methods/pix.svg'
  },
  {
    id: 'revolut_pay',
    name: 'Revolut Pay',
    type: 'wallet',
    regions: ['eu', 'uk'],
    logo: '/payment-methods/revolut.svg'
  },
  {
    id: 'satispay',
    name: 'Satispay',
    type: 'wallet',
    regions: ['italy'],
    logo: '/payment-methods/satispay.png'
  },
  {
    id: 'sepa_direct_debit',
    name: 'SEPA Direct Debit',
    type: 'bankDebit',
    regions: ['eu']
  },
  { id: 'stablecoins', name: 'Stablecoins', type: 'crypto', regions: ['global'] },
  {
    id: 'upi',
    name: 'UPI',
    type: 'bankTransfer',
    regions: ['india'],
    logo: '/payment-methods/upi.png'
  },
  {
    id: 'wechat_pay',
    name: 'WeChat Pay',
    type: 'wallet',
    regions: ['china'],
    logo: '/payment-methods/wechat.svg'
  }
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id'];
export type PaymentMethodType = (typeof PAYMENT_METHODS)[number]['type'];

/** Local copies of the payment method assets referenced by Dodo's checkout UI. */
export const PAYMENT_METHOD_LOGOS: Record<PaymentMethodId, string> = {
  ach_direct_debit: '/payment-methods/ach.svg',
  afterpay_clearpay: '/payment-methods/afterpay.svg',
  amazon_pay: '/payment-methods/amazon-pay.svg',
  apple_pay: '/payment-methods/apple-pay.svg',
  bancontact: '/payment-methods/bancontact.svg',
  billie: '/payment-methods/billie.svg',
  blik: '/payment-methods/blik.svg',
  cash_app: '/payment-methods/cashapp.svg',
  credit_card: '/payment-methods/card-generic.svg',
  debit_card: '/payment-methods/card-generic.svg',
  eps: '/payment-methods/eps.svg',
  google_pay: '/payment-methods/google-pay.svg',
  ideal: '/payment-methods/ideal.svg',
  kakao_pay: '/payment-methods/kakao-pay.svg',
  klarna: '/payment-methods/klarna.svg',
  multibanco: '/payment-methods/multibanco.svg',
  naver_pay: '/payment-methods/naver-pay.svg',
  payco: '/payment-methods/payco.svg',
  pix: '/payment-methods/pix.svg',
  revolut_pay: '/payment-methods/revolut-pay.svg',
  satispay: '/payment-methods/satispay.svg',
  sepa_direct_debit: '/payment-methods/sepa.svg',
  stablecoins: '/payment-methods/crypto.svg',
  upi: '/payment-methods/upi.svg',
  wechat_pay: '/payment-methods/wechat-pay.svg'
};

export const PAYMENT_METHOD_IDS = new Set<string>(PAYMENT_METHODS.map((method) => method.id));
export const DEFAULT_ENABLED_PAYMENT_METHOD_IDS = new Set<PaymentMethodId>([
  'credit_card',
  'debit_card'
]);

export function isPaymentMethodEnabled(
  methodId: PaymentMethodId,
  overrides: Record<string, boolean>
): boolean {
  return overrides[methodId] ?? DEFAULT_ENABLED_PAYMENT_METHOD_IDS.has(methodId);
}

export function canActivatePaymentMethod(methodId: string): methodId is PaymentMethodId {
  return DEFAULT_ENABLED_PAYMENT_METHOD_IDS.has(methodId as PaymentMethodId);
}
