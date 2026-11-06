const LEGACY_PAYMENT_METHODS = [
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

const ADDITIONAL_DODO_PAYMENT_METHODS = [
  ['ach', 'ACH', 'bankDebit'],
  ['affirm', 'Affirm', 'bnpl'],
  ['alfamart', 'Alfamart', 'bankTransfer'],
  ['ali_pay', 'Alipay', 'wallet'],
  ['ali_pay_hk', 'AlipayHK', 'wallet'],
  ['alma', 'Alma', 'bnpl'],
  ['atome', 'Atome', 'bnpl'],
  ['bacs', 'Bacs Direct Debit', 'bankDebit'],
  ['bancontact_card', 'Bancontact Card', 'card'],
  ['becs', 'BECS Direct Debit', 'bankDebit'],
  ['benefit', 'Benefit', 'wallet'],
  ['bizum', 'Bizum', 'wallet'],
  ['boleto', 'Boleto', 'bankTransfer'],
  ['bca_bank_transfer', 'BCA Bank Transfer', 'bankTransfer'],
  ['bni_va', 'BNI Virtual Account', 'bankTransfer'],
  ['bri_va', 'BRI Virtual Account', 'bankTransfer'],
  ['card_redirect', 'Card Redirect', 'card'],
  ['cimb_va', 'CIMB Virtual Account', 'bankTransfer'],
  ['classic', 'Classic Card', 'card'],
  ['credit', 'Credit Card', 'card'],
  ['crypto_currency', 'Cryptocurrency', 'crypto'],
  ['cashapp', 'Cash App', 'wallet'],
  ['dana', 'DANA', 'wallet'],
  ['danamon_va', 'Danamon Virtual Account', 'bankTransfer'],
  ['debit', 'Debit Card', 'card'],
  ['duit_now', 'DuitNow', 'bankTransfer'],
  ['efecty', 'Efecty', 'bankTransfer'],
  ['eft', 'EFT', 'bankTransfer'],
  ['fps', 'FPS', 'bankTransfer'],
  ['evoucher', 'E-voucher', 'bankTransfer'],
  ['giropay', 'giropay', 'bankTransfer'],
  ['givex', 'Givex', 'wallet'],
  ['go_pay', 'GoPay', 'wallet'],
  ['gcash', 'GCash', 'wallet'],
  ['interac', 'Interac', 'bankTransfer'],
  ['indomaret', 'Indomaret', 'bankTransfer'],
  ['local_bank_redirect', 'Local Bank Redirect', 'bankTransfer'],
  ['mandiri_va', 'Mandiri Virtual Account', 'bankTransfer'],
  ['knet', 'KNET', 'bankTransfer'],
  ['mb_way', 'MB WAY', 'wallet'],
  ['mobile_pay', 'MobilePay', 'wallet'],
  ['momo', 'MoMo', 'wallet'],
  ['momo_atm', 'MoMo ATM', 'bankTransfer'],
  ['online_banking_thailand', 'Online Banking Thailand', 'bankTransfer'],
  ['online_banking_czech_republic', 'Online Banking Czech Republic', 'bankTransfer'],
  ['online_banking_finland', 'Online Banking Finland', 'bankTransfer'],
  ['online_banking_fpx', 'Online Banking FPX', 'bankTransfer'],
  ['online_banking_poland', 'Online Banking Poland', 'bankTransfer'],
  ['online_banking_slovakia', 'Online Banking Slovakia', 'bankTransfer'],
  ['oxxo', 'OXXO', 'bankTransfer'],
  ['pago_efectivo', 'Pago Efectivo', 'bankTransfer'],
  ['permata_bank_transfer', 'Permata Bank Transfer', 'bankTransfer'],
  ['open_banking_uk', 'Open Banking UK', 'bankTransfer'],
  ['pay_bright', 'PayBright', 'bnpl'],
  ['paypal', 'PayPal', 'wallet'],
  ['paze', 'Paze', 'wallet'],
  ['pay_safe_card', 'Paysafecard', 'wallet'],
  ['przelewy24', 'Przelewy24', 'bankTransfer'],
  ['prompt_pay', 'PromptPay', 'bankTransfer'],
  ['pse', 'PSE', 'bankTransfer'],
  ['red_compra', 'RedCompra', 'card'],
  ['red_pagos', 'RedPagos', 'bankTransfer'],
  ['samsung_pay', 'Samsung Pay', 'wallet'],
  ['sepa', 'SEPA Direct Debit', 'bankDebit'],
  ['sepa_bank_transfer', 'SEPA Bank Transfer', 'bankTransfer'],
  ['sofort', 'Sofort', 'bankTransfer'],
  ['swish', 'Swish', 'wallet'],
  ['touch_n_go', 'Touch ’n Go', 'wallet'],
  ['trustly', 'Trustly', 'bankTransfer'],
  ['twint', 'TWINT', 'wallet'],
  ['upi_collect', 'UPI Collect', 'bankTransfer'],
  ['upi_intent', 'UPI Intent', 'bankTransfer'],
  ['vipps', 'Vipps', 'wallet'],
  ['viet_qr', 'VietQR', 'bankTransfer'],
  ['venmo', 'Venmo', 'wallet'],
  ['walley', 'Walley', 'bnpl'],
  ['we_chat_pay', 'WeChat Pay', 'wallet'],
  ['seven_eleven', '7-Eleven', 'bankTransfer'],
  ['lawson', 'Lawson', 'bankTransfer'],
  ['mini_stop', 'Ministop', 'bankTransfer'],
  ['family_mart', 'FamilyMart', 'bankTransfer'],
  ['seicomart', 'Seicomart', 'bankTransfer'],
  ['pay_easy', 'Pay-easy', 'bankTransfer'],
  ['local_bank_transfer', 'Local Bank Transfer', 'bankTransfer'],
  ['mifinity', 'MiFinity', 'wallet'],
  ['open_banking_pis', 'Open Banking PIS', 'bankTransfer'],
  ['direct_carrier_billing', 'Direct Carrier Billing', 'bankTransfer'],
  ['instant_bank_transfer', 'Instant Bank Transfer', 'bankTransfer'],
  ['zip', 'Zip', 'bnpl']
] as const;

export const PAYMENT_METHODS = [
  ...LEGACY_PAYMENT_METHODS,
  ...ADDITIONAL_DODO_PAYMENT_METHODS.map(([id, name, type]) => ({
    id,
    name,
    type,
    regions: [] as readonly string[]
  }))
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id'];
export type PaymentMethodType = (typeof PAYMENT_METHODS)[number]['type'];

/** Local copies of the payment method assets referenced by Dodo's checkout UI. */
export const PAYMENT_METHOD_LOGOS: Partial<Record<PaymentMethodId, string>> = {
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
  return PAYMENT_METHOD_IDS.has(methodId);
}
