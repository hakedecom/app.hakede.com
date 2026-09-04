import 'server-only';

import { wordlist } from '@scure/bip39/wordlists/english.js';
import { createHmac, randomInt } from 'node:crypto';

const WORDS_PER_CODE = 6;

function getRecoveryPepper() {
  const key = process.env.TOTP_ENCRYPTION_KEY;
  if (!key || key.length < 32) throw new Error('TOTP_ENCRYPTION_KEY is not configured');
  return key;
}

export function normalizeRecoveryCode(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function hashRecoveryCode(value: string) {
  return createHmac('sha256', getRecoveryPepper())
    .update(`totp-recovery:${normalizeRecoveryCode(value)}`)
    .digest('hex');
}

/** Generates high-entropy, human-readable recovery codes without retaining their plaintext. */
export function generateRecoveryCodes(count = 8) {
  return Array.from({ length: count }, () =>
    Array.from({ length: WORDS_PER_CODE }, () => wordlist[randomInt(wordlist.length)]).join('-')
  );
}
