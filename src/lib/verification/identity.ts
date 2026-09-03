import 'server-only';

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes
} from 'node:crypto';

export const IDENTITY_DOCUMENT_BUCKET = 'verification-documents';
export const IDENTITY_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const BUSINESS_VERIFICATION_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const IDENTITY_DOCUMENT_KEY_VERSION = 'v1';

type EncryptedDocument = {
  ciphertext: Buffer;
  iv: string;
  tag: string;
  keyVersion: string;
};

function keyFromEnvironment(
  name: 'PII_DOCUMENT_ENCRYPTION_KEY' | 'PII_NATIONAL_ID_ENCRYPTION_KEY' | 'PII_BLIND_INDEX_KEY'
) {
  const value = process.env[name];
  if (!value) throw new Error('PII_KEY_NOT_CONFIGURED');

  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) throw new Error('PII_KEY_NOT_CONFIGURED');

  return key;
}

export function encryptIdentityDocument(document: Buffer): EncryptedDocument {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    'aes-256-gcm',
    keyFromEnvironment('PII_DOCUMENT_ENCRYPTION_KEY'),
    iv
  );
  const ciphertext = Buffer.concat([cipher.update(document), cipher.final()]);

  return {
    ciphertext,
    iv: iv.toString('base64url'),
    tag: cipher.getAuthTag().toString('base64url'),
    keyVersion: IDENTITY_DOCUMENT_KEY_VERSION
  };
}

export function decryptIdentityDocument(input: {
  ciphertext: Buffer;
  iv: string;
  tag: string;
  keyVersion: string;
}) {
  if (input.keyVersion !== IDENTITY_DOCUMENT_KEY_VERSION)
    throw new Error('UNSUPPORTED_KEY_VERSION');

  const decipher = createDecipheriv(
    'aes-256-gcm',
    keyFromEnvironment('PII_DOCUMENT_ENCRYPTION_KEY'),
    Buffer.from(input.iv, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(input.tag, 'base64url'));

  return Buffer.concat([decipher.update(input.ciphertext), decipher.final()]);
}

export function encryptNationalId(nationalId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    'aes-256-gcm',
    keyFromEnvironment('PII_NATIONAL_ID_ENCRYPTION_KEY'),
    iv
  );
  const ciphertext = Buffer.concat([cipher.update(nationalId, 'utf8'), cipher.final()]);

  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${ciphertext.toString('base64url')}`;
}

export function nationalIdBlindIndex(nationalId: string) {
  return createHmac('sha256', keyFromEnvironment('PII_BLIND_INDEX_KEY'))
    .update(nationalId)
    .digest('hex');
}

export function encryptBankAccountIdentifier(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', bankAccountEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);

  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${ciphertext.toString('base64url')}`;
}

export function decryptBankAccountIdentifier(value: string) {
  const [version, iv, tag, ciphertext] = value.split('.');
  if (version !== 'v1' || !iv || !tag || !ciphertext)
    throw new Error('INVALID_BANK_ACCOUNT_CIPHERTEXT');

  const decipher = createDecipheriv(
    'aes-256-gcm',
    bankAccountEncryptionKey(),
    Buffer.from(iv, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64url')),
    decipher.final()
  ]).toString('utf8');
}

export function bankAccountBlindIndex(iban: string) {
  return createHmac('sha256', keyFromEnvironment('PII_BLIND_INDEX_KEY'))
    .update(`bank-account:${iban}`)
    .digest('hex');
}

export function encryptBusinessVerificationIdentifier(value: string) {
  return encryptBankAccountIdentifier(value);
}

function bankAccountEncryptionKey() {
  return Buffer.from(
    hkdfSync(
      'sha256',
      keyFromEnvironment('PII_NATIONAL_ID_ENCRYPTION_KEY'),
      Buffer.alloc(0),
      Buffer.from('hakede:bank-account-identifier:v1'),
      32
    )
  );
}

export function sha256(value: Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

export function isPdf(value: Buffer) {
  return value.length >= 5 && value.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function isValidTurkishNationalId(value: string) {
  if (!/^\d{11}$/.test(value) || value[0] === '0') return false;

  const digits = [...value].map(Number);
  const oddTotal = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenTotal = digits[1] + digits[3] + digits[5] + digits[7];
  const tenthDigit = (oddTotal * 7 - evenTotal) % 10;
  const eleventhDigit = digits.slice(0, 10).reduce((total, digit) => total + digit, 0) % 10;

  return tenthDigit === digits[9] && eleventhDigit === digits[10];
}

export function isAdultBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const birthDate = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(birthDate.getTime()) || birthDate > new Date()) return false;

  const today = new Date();
  const age =
    today.getUTCFullYear() -
    birthDate.getUTCFullYear() -
    Number(
      today.getUTCMonth() < birthDate.getUTCMonth() ||
        (today.getUTCMonth() === birthDate.getUTCMonth() &&
          today.getUTCDate() < birthDate.getUTCDate())
    );

  return age >= 18;
}
