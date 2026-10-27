import { requireHakedeEmailAccess } from '@/features/auth/server/hakede-access';

export default async function InternalExclusiveLayout({ children }: { children: React.ReactNode }) {
  await requireHakedeEmailAccess();
  return children;
}
