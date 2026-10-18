-- Public license operations resolve a key without a merchant API key.
create index if not exists license_keys_public_hash_idx
  on public.license_keys (key_hash);
