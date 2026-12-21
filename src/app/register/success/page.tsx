'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { App, Button } from 'antd';
import {
  HomeOutlined,
  LoginOutlined,
  CopyOutlined,
  DownloadOutlined,
  NotificationOutlined,
} from '@ant-design/icons';
import confetti from 'canvas-confetti';
import { Header } from '@/components/common/Header';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { StatusTag } from '@/components/common/StatusTag';
import { usePortal } from '@/context/portal-context';
import { downloadApplicationPdf } from '@/lib/application-pdf';
import { calculateMembershipFeeBreakdown } from '@/lib/utils';
import { Application } from '@/types';

function AnimatedGreenTickLogo() {
  return (
    <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
      {/* Pulsing outer halo */}
      <span className="absolute inset-0 rounded-full bg-green-400/25 animate-ping" />
      <span className="absolute inset-1 rounded-full bg-green-100 animate-pulse" />
      {/* Animated SVG circle + checkmark draw */}
      <svg
        viewBox="0 0 80 80"
        className="relative w-20 h-20 drop-shadow-md kpns-tick-pop"
        aria-hidden="true"
      >
        <circle cx="40" cy="40" r="36" fill="#16A34A" />
        <circle
          cx="40"
          cy="40"
          r="33"
          fill="none"
          stroke="#BBF7D0"
          strokeWidth="2.5"
          className="kpns-tick-ring"
        />
        <path
          d="M24 41.5 L35 52.5 L57 28.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="kpns-tick-path"
        />
      </svg>

      <style jsx>{`
        .kpns-tick-pop {
          animation: kpnsPop 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .kpns-tick-path {
          stroke-dasharray: 60;
          stroke-dashoffset: 60;
          animation: kpnsDraw 0.55s ease-out 0.2s forwards;
        }
        @keyframes kpnsPop {
          0% {
            transform: scale(0.4);
            opacity: 0;
          }
          70% {
            transform: scale(1.08);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes kpnsDraw {
          to {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}

function SuccessContent() {
  const { message } = App.useApp();
  const searchParams = useSearchParams();
  const { applications, clubSettings } = usePortal();
  const appId = searchParams.get('appId') || 'KPNS-APP-2026-0001';
  const nameParam = searchParams.get('name') || 'Applicant';
  const emailParam = searchParams.get('email') || 'your registered email';
  const [cachedApp, setCachedApp] = useState<Application | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('kpns_last_submitted_app');
        if (raw) {
          const parsed = JSON.parse(raw) as Application;
          if (parsed?.id === appId) {
            setCachedApp(parsed);
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    // Subtle celebration confetti burst
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#16A34A', '#3447AA', '#FBEAEB', '#22C55E'],
      });
    } catch {
      // ignore if reduced motion or unsupported
    }
  }, [appId]);

  const resolvedApp: Application = useMemo(() => {
    const fromContext = applications.find((a) => a.id === appId);
    if (fromContext) return fromContext;
    if (cachedApp) return cachedApp;

    const fallbackFees = calculateMembershipFeeBreakdown(new Date());
    return {
      id: appId,
      status: 'PENDING',
      appliedDate: new Date().toISOString().split('T')[0],
      name: nameParam,
      fatherName: '—',
      whatsapp: '—',
      email: emailParam,
      bloodGroup: '—',
      dob: '',
      villageTown: 'Khejurda',
      district: 'Purba Medinipur',
      state: 'West Bengal',
      country: 'India',
      pincode: '721422',
      termsAccepted: true,
      registrationFee: fallbackFees.registrationFee,
      monthlySubscriptionFee: fallbackFees.monthlySubscriptionFee,
      subscriptionMonths: fallbackFees.monthsCount,
      subscriptionPeriod: fallbackFees.periodLabel,
      subscriptionTotal: fallbackFees.subscriptionTotal,
      totalPayableAmount: fallbackFees.totalAmount,
    };
  }, [appId, applications, cachedApp, emailParam, nameParam]);

  const handleCopy = () => {
    navigator.clipboard.writeText(appId);
    message.success('Application ID copied to clipboard!');
  };

  const handleDownloadPdf = () => {
    downloadApplicationPdf(resolvedApp, clubSettings, { audience: 'APPLICANT' });
    message.success('Preparing your Membership Application PDF...');
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4 text-center w-full">
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
        {/* Green Tick Animation Logo */}
        <AnimatedGreenTickLogo />

        <div className="space-y-2">
          <span className="inline-block px-3 py-0.5 rounded-full bg-green-100 text-green-700 text-[11px] font-extrabold uppercase tracking-wider">
            Submission Confirmed
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
            Application Submitted Successfully!
          </h1>
          <p className="text-sm text-gray-600">
            Thank you, <strong className="text-gray-900">{resolvedApp.name}</strong>, for applying
            for membership at <strong>খেজুরদা পল্লীউন্নয়ন নারায়ণ সংঘ</strong>.
          </p>
        </div>

        {/* Application Number Card */}
        <div className="bg-[#FBEAEB] p-5 rounded-2xl border border-pink-200 space-y-2 text-center">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            Your Application Number is
          </p>
          <div className="flex items-center justify-center gap-2">
            <span className="font-mono text-xl sm:text-2xl font-black text-[#3447AA] tracking-wider">
              {appId}
            </span>
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-gray-600 hover:text-[#3447AA] transition"
              title="Copy Application Number"
            >
              <CopyOutlined />
            </button>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-gray-600">Status:</span>
              <StatusTag status={resolvedApp.status} />
            </span>
            {resolvedApp.totalPayableAmount !== undefined && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#3447AA] font-bold border border-pink-200">
                Fee: ₹{resolvedApp.totalPayableAmount} (
                {resolvedApp.paymentMode === 'ONLINE' ? 'Online' : 'Offline'})
              </span>
            )}
          </div>
        </div>

        {/* Payment Screenshot Reminder for Online Payment */}
        {resolvedApp.paymentMode === 'ONLINE' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left flex items-start gap-3 text-xs text-amber-900">
            <NotificationOutlined className="text-amber-600 text-base mt-0.5 shrink-0 animate-pulse" />
            <div className="space-y-1">
              <p className="font-extrabold">Online Payment Screenshot Reminder</p>
              <p className="leading-relaxed">
                If your payment of <strong>₹{resolvedApp.totalPayableAmount}</strong> is done,
                please send your <strong>payment screenshot</strong> along with Application Number{' '}
                <strong className="font-mono">{appId}</strong> to our{' '}
                <strong>Treasurer</strong>, <strong>General Secretary</strong>, or{' '}
                <strong>IT Secretary</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Download Application as PDF CTA */}
        <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-200 space-y-3">
          <p className="text-xs text-gray-600 font-medium">
            Keep a copy of your complete KPNS membership application form for your records.
          </p>
          <Button
            type="primary"
            size="large"
            icon={<DownloadOutlined />}
            onClick={handleDownloadPdf}
            block
            className="bg-[#3447AA] hover:bg-[#283887] font-bold text-sm h-11 rounded-xl shadow-md"
          >
            Download Application as PDF
          </Button>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed">
          You will receive further verification details and admission status on your registered
          email: <span className="font-semibold text-gray-700">{resolvedApp.email}</span>.
        </p>

        {/* Actions */}
        <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/" className="w-full sm:w-auto">
            <Button
              size="large"
              icon={<HomeOutlined />}
              className="w-full sm:w-auto font-semibold text-xs sm:text-sm h-11 px-6 rounded-xl"
            >
              Back to Home
            </Button>
          </Link>

          <Link href="/login" className="w-full sm:w-auto">
            <Button
              size="large"
              icon={<LoginOutlined />}
              className="w-full sm:w-auto border-[#3447AA] text-[#3447AA] font-bold text-xs sm:text-sm h-11 px-6 rounded-xl"
            >
              Member Login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ApplicationSuccessPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col pb-20 lg:pb-12">
      <Header />
      <main className="flex-1 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="text-center py-20 text-gray-500">Loading submission status...</div>
          }
        >
          <SuccessContent />
        </Suspense>
      </main>
      <MobileBottomNav />
    </div>
  );
}
