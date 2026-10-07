export type CreditRecord = {
  id: string;
  name: string;
  unitName: string;
  type: 'custom' | 'fiat';
  currency: string;
  expiry: string;
  entityId: string;
  customerCount: number;
  balances: CreditBalance[];
  precision?: number;
  rollover?: boolean;
  rolloverPercentage?: number;
  rolloverTimeframeCount?: number;
  rolloverTimeframe?: string;
  rolloverCount?: number;
  overage?: boolean;
  overageLimit?: number;
  pricePerUnit?: string;
  overageBehavior?: string;
  archived?: boolean;
};

export type CreditBalance = {
  customerName: string;
  customerEmail: string;
  balance: number;
  overage: number;
  lastTransaction: string | null;
};

export function generateCreditEntityId(): string {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const result = new Uint8Array(22);
  crypto.getRandomValues(result);
  return `cde_${Array.from(result, (value) => alphabet[value % alphabet.length]).join('')}`;
}
