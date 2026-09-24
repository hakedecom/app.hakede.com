-- Credit entitlement public IDs use the dashboard/API cde_ prefix.
-- Preserve the existing opaque suffix so references can be updated safely.
begin;

update public.credit_entitlements
set public_id = 'cde_' || substring(public_id from 6),
    updated_at = now()
where left(public_id, 5) = 'cent_';

commit;
