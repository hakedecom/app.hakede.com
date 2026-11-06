'use client';

const DATABASE_NAME = 'hakede-session-security';
const STORE_NAME = 'device-keys';
const RECORD_ID = 'current';

export type StoredDeviceKey = {
  deviceId: string;
  keyPair: CryptoKeyPair;
};

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, 1);
    request.addEventListener('error', () => reject(request.error), { once: true });
    request.addEventListener('upgradeneeded', () => request.result.createObjectStore(STORE_NAME), {
      once: true
    });
    request.addEventListener('success', () => resolve(request.result), { once: true });
  });
}

async function readStoredDevice() {
  const database = await openDatabase();
  return new Promise<StoredDeviceKey | null>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).get(RECORD_ID);
    request.addEventListener('error', () => reject(request.error), { once: true });
    request.addEventListener(
      'success',
      () => resolve((request.result as StoredDeviceKey | undefined) ?? null),
      {
        once: true
      }
    );
  });
}

async function saveStoredDevice(device: StoredDeviceKey) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(device, RECORD_ID);
    transaction.addEventListener('error', () => reject(transaction.error), { once: true });
    transaction.addEventListener('complete', () => resolve(), { once: true });
  });
}

export async function getOrCreateDeviceKey() {
  const existing = await readStoredDevice();
  if (existing) return existing;

  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
    'verify'
  ]);
  const device = { deviceId: crypto.randomUUID(), keyPair };
  await saveStoredDevice(device);
  return device;
}

function bytesToBase64Url(bytes: ArrayBuffer) {
  const encoded = btoa(String.fromCharCode(...new Uint8Array(bytes)));
  return encoded.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function postJson<T>(path: string, body: unknown) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
    cache: 'no-store'
  });
  const data = (await response.json().catch(() => null)) as T | null;
  return { response, data };
}

type DeviceRequestStage = 'REGISTER' | 'CHALLENGE' | 'VERIFY';

export class DeviceGrantRequestError extends Error {
  constructor(
    readonly stage: DeviceRequestStage,
    readonly status: number,
    reason?: string
  ) {
    super(`DEVICE_${stage}_HTTP_${status}${reason ? `:${reason}` : ''}`);
    this.name = 'DeviceGrantRequestError';
  }
}

function deviceRequestError(stage: DeviceRequestStage, status: number, reason?: string) {
  return new DeviceGrantRequestError(stage, status, reason);
}

export function deviceGrantFailureDisposition(error: unknown) {
  if (error instanceof DeviceGrantRequestError) {
    if (error.stage === 'CHALLENGE' && error.status === 404) return 'reenroll' as const;
    if (error.status === 408 || error.status === 429 || error.status >= 500) {
      return 'retry' as const;
    }
    return 'stop' as const;
  }
  return error instanceof TypeError ? ('retry' as const) : ('stop' as const);
}

export async function establishDeviceGrant({ allowEnrollment }: { allowEnrollment: boolean }) {
  let device = await getOrCreateDeviceKey();
  let registeredDeviceId = device.deviceId;

  if (allowEnrollment) {
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', device.keyPair.publicKey);
    let registration = await postJson<{ deviceId?: string; error?: string }>(
      '/api/security/device/register',
      {
        deviceId: device.deviceId,
        publicKeyJwk,
        label: 'Browser device'
      }
    );
    // A browser profile can be reused by another account. Keep the key, but
    // rotate only the opaque device identifier when the API proves it belongs
    // to a different user, then retry the idempotent registration once.
    if (registration.response.status === 409) {
      device = { ...device, deviceId: crypto.randomUUID() };
      await saveStoredDevice(device);
      registration = await postJson<{ deviceId?: string; error?: string }>(
        '/api/security/device/register',
        {
          deviceId: device.deviceId,
          publicKeyJwk,
          label: 'Browser device'
        }
      );
    }
    if (!registration.response.ok) {
      const reason = registration.data?.error ?? 'UNKNOWN';
      throw deviceRequestError('REGISTER', registration.response.status, reason);
    }
    if (!registration.data?.deviceId) {
      throw new Error('DEVICE_REGISTER_INVALID_RESPONSE');
    }
    registeredDeviceId = registration.data.deviceId;
    if (registeredDeviceId !== device.deviceId) {
      device = { ...device, deviceId: registeredDeviceId };
      await saveStoredDevice(device);
    }
  }

  const challenge = await postJson<{ challengeId: string; nonce: string }>(
    '/api/security/device/challenge',
    {
      deviceId: registeredDeviceId
    }
  );
  if (!challenge.response.ok || !challenge.data) {
    throw deviceRequestError('CHALLENGE', challenge.response.status);
  }

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    device.keyPair.privateKey,
    new TextEncoder().encode(challenge.data.nonce)
  );
  const verification = await postJson<{ error?: string }>('/api/security/device/verify', {
    challengeId: challenge.data.challengeId,
    nonce: challenge.data.nonce,
    signature: bytesToBase64Url(signature)
  });
  if (!verification.response.ok) {
    throw deviceRequestError('VERIFY', verification.response.status);
  }
}

export async function renewDeviceGrant() {
  try {
    await establishDeviceGrant({ allowEnrollment: false });
  } catch (error) {
    if (deviceGrantFailureDisposition(error) !== 'reenroll') throw error;
    await establishDeviceGrant({ allowEnrollment: true });
  }
}
