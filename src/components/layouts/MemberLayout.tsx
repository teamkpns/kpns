'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  DashboardOutlined,
  UserOutlined,
  KeyOutlined,
  BellOutlined,
  LogoutOutlined,
  SwapOutlined,
  WalletOutlined,
  AuditOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { Button, Avatar } from 'antd';
import { Header } from '@/components/common/Header';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { PortalShellSkeleton } from '@/components/common/Skeletons';
import { usePortal } from '@/context/portal-context';
import { KPNS_COLORS } from '@/lib/constants';
import { hasMemberDuesAccess, hasReportsAccess } from '@/lib/utils';

export const MemberLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, currentRole, members, isLoading, notifications, logout, switchDemoUser } = usePortal();
  const unread = notifications.filter((n) => !n.read).length;
  const isAdmin = currentRole === 'ADMIN' || currentRole === 'SUPERADMIN';
  const canViewMemberDues = hasMemberDuesAccess(currentUser, currentRole, members);
  const canViewReports = hasReportsAccess(currentUser, currentRole, members);
  const showCommitteeSection = canViewMemberDues || canViewReports;

  // Protect member routes: Only authenticated users can view
  useEffect(() => {
    if (!isLoading && !currentUser) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [currentUser, isLoading, router, pathname]);

  const navItems: Array<{
    label: string;
    href: string;
    icon: React.ReactNode;
    badge?: number;
    badgeText?: string;
  }> = [
    { label: 'Dashboard', href: '/member/dashboard', icon: <DashboardOutlined /> },
    { label: 'My Profile', href: '/member/profile', icon: <UserOutlined /> },
    { label: 'Transactions', href: '/member/transactions', icon: <WalletOutlined /> },
    { label: 'Change Password', href: '/member/password', icon: <KeyOutlined /> },
    { label: 'Notifications', href: '/member/notifications', icon: <BellOutlined />, badge: unread },
  ];

  const committeeNavItems: Array<{
    label: string;
    href: string;
    icon: React.ReactNode;
  }> = [
    ...(canViewMemberDues
      ? [{ label: 'All Member Dues', href: '/admin/dues', icon: <AuditOutlined /> }]
      : []),
    ...(canViewReports
      ? [{ label: 'Reports & Analytics', href: '/admin/reports', icon: <BarChartOutlined /> }]
      : []),
  ];

  // If session is initializing or user is not authenticated, show skeleton
  if (isLoading || !currentUser) {
    return <PortalShellSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col pb-20 lg:pb-8">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs sticky top-24 space-y-4">
              {/* Member Card */}
              <div className="bg-[#FBEAEB] p-3.5 rounded-xl border border-pink-200/80">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    src={currentUser?.avatarUrl}
                    style={{ backgroundColor: KPNS_COLORS.primary }}
                    icon={<UserOutlined />}
                    size="default"
                  />
                  <div className="overflow-hidden">
                    <p className="font-bold text-gray-900 text-xs truncate leading-tight">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[#3447AA] font-mono font-semibold">
                      {currentUser.memberId}
                    </p>
                    <span className="inline-block mt-0.5 text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-white text-[#3447AA] rounded">
                      {currentUser.role}
                    </span>
                  </div>
                </div>
              </div>

              {/* Navigation Items */}
              <div className="space-y-1">
                <div className="px-3 py-1 text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                  Member Area
                </div>

                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition ${
                        isActive
                          ? 'bg-[#FBEAEB] text-[#3447AA] font-bold border border-pink-200/80 shadow-xs'
                          : 'text-gray-600 font-semibold hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-base">{item.icon}</span>
                        <span>{item.label}</span>
                      </div>
                      {item.badge && item.badge > 0 ? (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                            isActive ? 'bg-white text-[#3447AA]' : 'bg-[#3447AA] text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : item.badgeText ? (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isActive ? 'bg-white text-[#3447AA]' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.badgeText}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>

              {/* Separate Committee Section */}
              {showCommitteeSection && committeeNavItems.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-1">
                  <div className="px-3 py-1 text-[11px] font-bold tracking-wider text-amber-800/80 uppercase flex items-center justify-between">
                    <span>Committee</span>
                    <span className="bg-amber-100 text-amber-800 text-[9px] px-2 py-0.5 rounded font-extrabold">
                      ACCESS
                    </span>
                  </div>

                  {committeeNavItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition ${
                          isActive
                            ? 'bg-[#FBEAEB] text-[#3447AA] font-bold border border-pink-200/80 shadow-xs'
                            : 'text-gray-600 font-semibold hover:bg-amber-50/70 hover:text-gray-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-base">{item.icon}</span>
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Bottom Actions (Switch Role for Admin & Logout) */}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                {isAdmin && (
                  <Link href="/admin/dashboard">
                    <Button
                      block
                      className="rounded-xl border-[#3447AA] text-[#3447AA] font-bold text-xs h-9 mb-2"
                    >
                      Go to Admin Portal
                    </Button>
                  </Link>
                )}

                <Button
                  danger
                  block
                  icon={<LogoutOutlined />}
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="rounded-xl font-bold text-xs h-9"
                >
                  Logout
                </Button>
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <section className="col-span-1 lg:col-span-9">{children}</section>
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
};
