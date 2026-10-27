import { requireHakedeEmailAccess } from '@/features/auth/server/hakede-access';

export default async function InternalElementsLayout({ children }: { children: React.ReactNode }) {
  await requireHakedeEmailAccess();
  return children;
}
