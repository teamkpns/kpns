'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Spin } from 'antd';

export default function AdminDashboardDuesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/dues');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center">
      <Spin size="large" />
      <p className="mt-4 text-xs font-semibold text-gray-500">Opening Member Dues...</p>
    </div>
  );
}
