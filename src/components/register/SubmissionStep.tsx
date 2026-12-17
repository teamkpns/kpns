'use client';

import React, { useState } from 'react';
import { Button, Tag } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  DownOutlined,
  EditOutlined,
  FileProtectOutlined,
  SendOutlined,
  UpOutlined,
} from '@ant-design/icons';
import { formatDate, maskAadhaar, MembershipFeeBreakdown } from '@/lib/utils';
import { MEMBERSHIP_DECLARATION, MEMBERSHIP_TERMS } from '@/lib/membership-terms';
import { PaymentModeOption } from '@/components/register/PaymentStep';

interface SubmissionStepProps {
  formData: any;
  feeBreakdown: MembershipFeeBreakdown;
  paymentMode: PaymentModeOption | null;
  paymentReference: string;
  onEditStep: (step: number) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
}

export function SubmissionStep({
  formData,
  feeBreakdown,
  paymentMode,
  paymentReference,
  onEditStep,
  onBack,
  onSubmit,
  submitting,
}: SubmissionStepProps) {
  const [showAllTerms, setShowAllTerms] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-wide flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#3447AA] text-white text-xs flex items-center justify-center font-bold shrink-0">
            6
          </span>
          Final Application Submission
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Verify your complete KPNS Membership Application below before final submission.
        </p>
      </div>

      {/* 1. Personal Information */}
      <div className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-gray-200">
        <div className="flex items-center justify-between mb-3 border-b border-gray-200/80 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA]">
            1. Personal Information
          </span>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEditStep(0)}
            className="text-[#3447AA] font-semibold text-xs"
          >
            Edit
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-gray-400 font-medium">Member Name</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.name}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Father&apos;s Name</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.fatherName}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">WhatsApp Number</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.whatsapp}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Alternative Mobile</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.altMobile || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Email ID</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5 break-all">{formData.email}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Blood Group</p>
            <p className="font-bold text-[#DC2626] text-sm mt-0.5">{formData.bloodGroup}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Date of Birth</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formatDate(formData.dob)}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Aadhaar</p>
            <p className="font-mono text-gray-800 mt-0.5">{maskAadhaar(formData.aadhaar)}</p>
          </div>
        </div>
      </div>

      {/* 2. Address Details */}
      <div className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-gray-200">
        <div className="flex items-center justify-between mb-3 border-b border-gray-200/80 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA]">
            2. Residential Address Details
          </span>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEditStep(1)}
            className="text-[#3447AA] font-semibold text-xs"
          >
            Edit
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-gray-400 font-medium">House Number</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.houseNumber || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Village / Town</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.villageTown}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Post Office</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.postOffice || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Police Station</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.policeStation || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">City / Block</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.city || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">District</p>
            <p className="font-bold text-[#3447AA] text-sm mt-0.5">
              {formData.district || 'Purba Medinipur'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">State &amp; Country</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">
              {formData.state || 'West Bengal'}, {formData.country || 'India'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Pincode</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">{formData.pincode}</p>
          </div>
        </div>
      </div>

      {/* 3. Membership Terms & Conditions */}
      <div className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-gray-200 space-y-3">
        <div className="flex items-center justify-between border-b border-gray-200/80 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA] flex items-center gap-1.5">
            <FileProtectOutlined />
            3. Membership Terms &amp; Conditions (পরিশিষ্ট ঘ)
          </span>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEditStep(3)}
            className="text-[#3447AA] font-semibold text-xs"
          >
            View / Edit
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-gray-200 text-xs">
          <div className="flex items-center gap-2 text-green-700 font-bold">
            <CheckCircleFilled className="text-green-600 text-sm" />
            <span>
              All {MEMBERSHIP_TERMS.length} Terms &amp; Part 2 Declaration Accepted (✓)
            </span>
          </div>
          <Button
            type="link"
            size="small"
            onClick={() => setShowAllTerms((prev) => !prev)}
            icon={showAllTerms ? <UpOutlined /> : <DownOutlined />}
            className="text-xs font-bold text-[#3447AA] px-0"
          >
            {showAllTerms ? 'Hide Full Terms' : 'Show Full Terms'}
          </Button>
        </div>

        {showAllTerms && (
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 max-h-72 overflow-y-auto space-y-2.5 text-xs">
            {MEMBERSHIP_TERMS.map((term) => (
              <div key={term.id} className="pb-2 border-b border-gray-100 last:border-0 last:pb-0">
                <p className="font-bold text-gray-900 flex items-center gap-1.5">
                  <CheckCircleFilled className="text-green-600 shrink-0" />
                  <span>{term.title}</span>
                </p>
                <p className="text-gray-600 mt-0.5 pl-5">{term.english}</p>
                <p className="text-gray-500 mt-0.5 pl-5">{term.bengali}</p>
              </div>
            ))}
            <div className="bg-[#FBEAEB]/70 rounded-xl p-3 border border-pink-200 space-y-1">
              <p className="font-bold text-gray-900">{MEMBERSHIP_DECLARATION.english}</p>
              <p className="text-gray-700">{MEMBERSHIP_DECLARATION.bengali}</p>
            </div>
          </div>
        )}
      </div>

      {/* 4. Payment Details */}
      <div className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-gray-200 space-y-3">
        <div className="flex items-center justify-between border-b border-gray-200/80 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA]">
            4. Fee &amp; Payment Summary
          </span>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEditStep(4)}
            className="text-[#3447AA] font-semibold text-xs"
          >
            Edit
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-gray-400 font-medium">Registration Fee</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">
              ₹{feeBreakdown.registrationFee}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Subscription Period</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">
              {feeBreakdown.periodLabel} ({feeBreakdown.monthsCount} × ₹
              {feeBreakdown.monthlySubscriptionFee})
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Subscription Amount</p>
            <p className="font-bold text-gray-800 text-sm mt-0.5">
              ₹{feeBreakdown.subscriptionTotal}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-medium">Total Payable</p>
            <p className="font-black text-[#3447AA] text-base mt-0.5">
              ₹{feeBreakdown.totalAmount}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-500 font-medium">Selected Payment Mode:</span>
            <Tag color={paymentMode === 'ONLINE' ? 'blue' : 'green'} className="font-bold m-0">
              {paymentMode === 'ONLINE' ? 'ONLINE PAYMENT (UPI / BANK)' : 'OFFLINE PAYMENT (CASH)'}
            </Tag>
          </div>
          {paymentReference && (
            <div className="font-mono text-gray-700">
              <strong>Ref / UTR:</strong> {paymentReference}
            </div>
          )}
        </div>

        {paymentMode === 'ONLINE' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
            <strong>Reminder:</strong> Please make sure to send your payment screenshot (with your
            Application Number shown on the next screen) to our <strong>Treasurer</strong>,{' '}
            <strong>General Secretary</strong>, or <strong>IT Secretary</strong>.
          </div>
        )}
      </div>

      {/* Navigation & Final Submit */}
      <div className="pt-2 flex items-center justify-between gap-3">
        <Button
          size="large"
          icon={<ArrowLeftOutlined />}
          onClick={onBack}
          className="font-semibold text-sm h-11 px-5 rounded-xl"
        >
          Back
        </Button>

        <Button
          type="primary"
          size="large"
          icon={<SendOutlined />}
          loading={submitting}
          onClick={onSubmit}
          className="bg-green-600 hover:bg-green-700 border-green-600 font-bold text-sm h-11 px-7 rounded-xl shadow-md"
        >
          Final Submit Application
        </Button>
      </div>
    </div>
  );
}
