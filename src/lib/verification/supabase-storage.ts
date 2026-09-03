import 'server-only';

import { IDENTITY_DOCUMENT_BUCKET } from './identity';

function storageConfiguration() {
  const projectUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!projectUrl || !secretKey) throw new Error('SUPABASE_STORAGE_NOT_CONFIGURED');

  const url = new URL(projectUrl);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co')) {
    throw new Error('SUPABASE_STORAGE_NOT_CONFIGURED');
  }

  return { projectUrl: url, secretKey };
}

function objectUrl(objectKey: string) {
  const { projectUrl } = storageConfiguration();
  const encodedPath = objectKey.split('/').map(encodeURIComponent).join('/');
  return new URL(
    `/storage/v1/object/${IDENTITY_DOCUMENT_BUCKET}/${encodedPath}`,
    projectUrl
  ).toString();
}

function headers() {
  const { secretKey } = storageConfiguration();
  return { apikey: secretKey, authorization: `Bearer ${secretKey}` };
}

export async function uploadEncryptedIdentityDocument(objectKey: string, ciphertext: Buffer) {
  const response = await fetch(objectUrl(objectKey), {
    method: 'POST',
    headers: {
      ...headers(),
      'content-type': 'application/octet-stream',
      'x-upsert': 'false'
    },
    body: ciphertext,
    cache: 'no-store'
  });

  if (!response.ok) throw new Error('STORAGE_UPLOAD_FAILED');
}

export async function downloadEncryptedIdentityDocument(objectKey: string) {
  const response = await fetch(objectUrl(objectKey), {
    headers: headers(),
    cache: 'no-store'
  });

  if (!response.ok) throw new Error('STORAGE_DOWNLOAD_FAILED');
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteEncryptedIdentityDocument(objectKey: string) {
  const response = await fetch(objectUrl(objectKey), {
    method: 'DELETE',
    headers: headers(),
    cache: 'no-store'
  });

  if (!response.ok && response.status !== 404) throw new Error('STORAGE_DELETE_FAILED');
}
