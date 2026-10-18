export type EntitlementType = 'digital_files' | 'license_key' | 'feature_flag';

export type Entitlement = {
  id: string;
  name: string;
  description?: string;
  type: EntitlementType;
  configuration: Record<string, unknown>;
  metadata: Record<string, unknown>;
  grant_count: number;
  file_count: number;
  created_at: string;
  updated_at: string;
};

export type EntitlementInput = {
  name: string;
  description?: string;
  type: EntitlementType;
  configuration: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  files?: StagedEntitlementFile[];
  removed_file_ids?: string[];
};

export type StagedEntitlementFile = {
  object_key: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  checksum_sha256: string;
};

// Persisted files are addressed by file id for downloads. The internal object
// key is intentionally not exposed after upload.
export type EntitlementFile = {
  id: string;
  file_name: string;
  mime_type?: string;
  size_bytes: number;
  checksum_sha256: string;
  status: string;
  created_at: string;
  download_url?: string;
};

export type EntitlementGrantStatus = 'Pending' | 'Delivered' | 'Failed' | 'Revoked';

export type EntitlementGrant = {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  status: EntitlementGrantStatus;
  granted_at: string;
  expires_at?: string;
};
