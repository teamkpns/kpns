'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShellSkeleton } from '@/components/common/Skeletons';

export default function AdminDashboardDuesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/dues');
  }, [router]);

  return <PortalShellSkeleton />;
}
