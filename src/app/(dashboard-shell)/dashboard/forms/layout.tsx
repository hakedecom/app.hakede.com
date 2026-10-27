import { requireHakedeEmailAccess } from '@/features/auth/server/hakede-access';

export default async function InternalFormsLayout({ children }: { children: React.ReactNode }) {
  await requireHakedeEmailAccess();
  return children;
}
