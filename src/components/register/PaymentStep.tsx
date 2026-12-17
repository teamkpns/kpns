'use client';

import React, { useState, useMemo } from 'react';
import { Button, Input, Tooltip, App } from 'antd';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  BankOutlined,
  CheckCircleFilled,
  CheckOutlined,
  CopyOutlined,
  CreditCardOutlined,
  DownloadOutlined,
  MobileOutlined,
  NotificationOutlined,
  QrcodeOutlined,
  ShopOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { DONATION_BANK_DETAILS } from '@/lib/constants';
import { MembershipFeeBreakdown } from '@/lib/utils';
import { Member } from '@/types';

export type PaymentModeOption = 'OFFLINE' | 'ONLINE';

interface PaymentStepProps {
  feeBreakdown: MembershipFeeBreakdown;
  paymentMode: PaymentModeOption | null;
  onSelectPaymentMode: (mode: PaymentModeOption) => void;
  paymentReference: string;
  onChangePaymentReference: (ref: string) => void;
  members: Member[];
  onBack: () => void;
  onNext: () => void;
}

const TARGET_CONTACT_ROLES = [
  'Treasurer',
  'General Secretary',
  'Information Technology Secretary',
];

export function PaymentStep({
  feeBreakdown,
  paymentMode,
  onSelectPaymentMode,
  paymentReference,
  onChangePaymentReference,
  members,
  onBack,
  onNext,
}: PaymentStepProps) {
  const { message } = App.useApp();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  // Resolve active Treasurer, General Secretary & IT Secretary contacts from club members
  const paymentContacts = useMemo(() => {
    return TARGET_CONTACT_ROLES.map((role) => {
      const matched = members.find(
        (m) => m.status === 'ACTIVE' && m.committeeRole === role
      );
      return {
        role,
        name: matched?.name,
        whatsapp: matched?.whatsapp,
      };
    });
  }, [members]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    message.success(`${label} copied to clipboard!`);
    setTimeout(() => {
      setCopiedField((prev) => (prev === label ? null : prev));
    }, 2000);
  };

  const handleModeSelect = (mode: PaymentModeOption) => {
    onSelectPaymentMode(mode);
    if (mode === 'ONLINE') {
      setFlashKey((k) => k + 1);
      message.warning({
        content:
          'Payment completed? Please send your payment screenshot to our Treasurer, Secretary, or IT Secretary, then proceed to submission.',
        duration: 6,
      });
    }
  };

  const upiWithAmountUrl = `${DONATION_BANK_DETAILS.upiIntentUrl}&am=${feeBreakdown.totalAmount}&tn=${encodeURIComponent(
    `KPNS Membership Fee (${feeBreakdown.periodLabel})`
  )}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-wide flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#3447AA] text-white text-xs flex items-center justify-center font-bold shrink-0">
            5
          </span>
          Membership Fee &amp; Payment
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Review the calculated admission &amp; subscription fee and choose your preferred payment method.
        </p>
      </div>

      {/* Top Amount Summary Card */}
      <div className="bg-gradient-to-br from-[#3447AA] via-[#2A3B94] to-[#1E2C78] text-white rounded-3xl p-5 sm:p-6 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-pink-100 text-[11px] font-bold uppercase tracking-wider">
              Payable for {feeBreakdown.periodLabel}
            </span>
            <p className="text-xs text-blue-100/90 mt-1.5">
              Registration Fee + Monthly Subscription ({feeBreakdown.monthsCount}{' '}
              {feeBreakdown.monthsCount === 1 ? 'month' : 'months'} up to December {feeBreakdown.year})
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-pink-200 font-bold">
              Total Payable Amount
            </p>
            <p className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              ₹{feeBreakdown.totalAmount.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Itemized Calculation Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
            <p className="text-blue-100/80 text-[11px]">Registration Amount</p>
            <p className="text-base font-black text-white mt-0.5">
              ₹{feeBreakdown.registrationFee}
            </p>
            <p className="text-[10px] text-pink-200/90">One-time admission fee</p>
          </div>

          <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
            <p className="text-blue-100/80 text-[11px]">Monthly Subscription Fee</p>
            <p className="text-base font-black text-white mt-0.5">
              ₹{feeBreakdown.monthlySubscriptionFee} / month
            </p>
            <p className="text-[10px] text-pink-200/90">
              {feeBreakdown.periodLabel} ({feeBreakdown.monthsCount}{' '}
              {feeBreakdown.monthsCount === 1 ? 'mo' : 'mos'})
            </p>
          </div>

          <div className="bg-white/15 rounded-2xl p-3 border border-pink-200/30">
            <p className="text-pink-100 text-[11px] font-semibold">Subscription Subtotal</p>
            <p className="text-base font-black text-white mt-0.5">
              ₹{feeBreakdown.subscriptionTotal}
            </p>
            <p className="text-[10px] text-pink-100">
              {feeBreakdown.monthsCount} × ₹{feeBreakdown.monthlySubscriptionFee} + ₹
              {feeBreakdown.registrationFee} = <strong>₹{feeBreakdown.totalAmount}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Payment Option Selector */}
      <div className="space-y-3">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-gray-800">
          Select Payment Method *
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Option 1: Offline Payment */}
          <button
            type="button"
            onClick={() => handleModeSelect('OFFLINE')}
            className={`text-left p-4 rounded-2xl border-2 transition flex items-start gap-3 ${
              paymentMode === 'OFFLINE'
                ? 'border-[#3447AA] bg-blue-50/50 shadow-xs'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                paymentMode === 'OFFLINE'
                  ? 'bg-[#3447AA] text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              <ShopOutlined />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm text-gray-900">Offline Payment</span>
                {paymentMode === 'OFFLINE' && (
                  <CheckCircleFilled className="text-[#3447AA] text-base shrink-0" />
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Pay ₹{feeBreakdown.totalAmount} directly in cash at the KPNS office / to the
                Treasurer and proceed to submission.
              </p>
            </div>
          </button>

          {/* Option 2: Online Payment */}
          <button
            type="button"
            onClick={() => handleModeSelect('ONLINE')}
            className={`text-left p-4 rounded-2xl border-2 transition flex items-start gap-3 ${
              paymentMode === 'ONLINE'
                ? 'border-[#3447AA] bg-blue-50/50 shadow-xs'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                paymentMode === 'ONLINE'
                  ? 'bg-[#3447AA] text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              <CreditCardOutlined />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm text-gray-900">Online Payment</span>
                {paymentMode === 'ONLINE' && (
                  <CheckCircleFilled className="text-[#3447AA] text-base shrink-0" />
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Pay ₹{feeBreakdown.totalAmount} via UPI QR Code or Bank Transfer to the official
                KPNS bank account.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Offline Confirmation Note */}
      {paymentMode === 'OFFLINE' && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-green-900">
          <CheckCircleFilled className="text-green-600 text-base mt-0.5 shrink-0" />
          <div className="space-y-1">
            <p className="font-bold">Offline Payment Selected (₹{feeBreakdown.totalAmount})</p>
            <p className="text-green-800/90 leading-relaxed">
              You can proceed directly to the final submission page. Please pay ₹
              {feeBreakdown.totalAmount} to our Treasurer or Secretary with your Application Number
              and collect an official money receipt.
            </p>
          </div>
        </div>
      )}

      {/* Online Payment Bank Details + Flashing Screenshot Alert */}
      {paymentMode === 'ONLINE' && (
        <div key={flashKey} className="space-y-4">
          {/* Flashing Highlight Banner */}
          <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-[#FBEAEB] to-amber-50 p-4 shadow-sm space-y-2.5">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center text-base shrink-0 animate-pulse">
                <NotificationOutlined />
              </span>
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white animate-pulse">
                    Important Notice
                  </span>
                  <h4 className="text-xs sm:text-sm font-black text-gray-900">
                    Send Payment Screenshot After Payment
                  </h4>
                </div>
                <p className="text-xs text-gray-800 leading-relaxed">
                  If payment of <strong>₹{feeBreakdown.totalAmount}</strong> is done, please send
                  your <strong>payment screenshot</strong> (along with your Name &amp; Mobile
                  Number) to our <strong>Treasurer</strong>, <strong>Secretary</strong>, or{' '}
                  <strong>IT Secretary</strong>, and then proceed for submission.
                </p>
              </div>
            </div>

            {/* Quick Office Bearer Contacts */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {paymentContacts.map((contact) => (
                <div
                  key={contact.role}
                  className="bg-white/90 rounded-xl p-2.5 border border-amber-200/80 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-[#3447AA] truncate">
                      {contact.role === 'Information Technology Secretary'
                        ? 'IT Secretary'
                        : contact.role}
                    </p>
                    <p className="font-bold text-gray-900 truncate">
                      {contact.name || 'KPNS Office Bearer'}
                    </p>
                    {contact.whatsapp && (
                      <p className="text-[11px] font-mono text-gray-600">{contact.whatsapp}</p>
                    )}
                  </div>
                  {contact.whatsapp && (
                    <a
                      href={`https://wa.me/91${contact.whatsapp.replace(/\D/g, '').slice(-10)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-lg bg-green-100 hover:bg-green-200 text-green-700 flex items-center justify-center shrink-0 transition"
                      title={`WhatsApp ${contact.role}`}
                    >
                      <WhatsAppOutlined />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Official KPNS Bank & QR Details */}
          <div className="bg-[#F8FAFC] rounded-3xl border border-gray-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2">
                <BankOutlined className="text-[#3447AA] text-base" />
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-900">
                  KPNS Official Bank &amp; UPI Details
                </span>
              </div>
              <img
                src={DONATION_BANK_DETAILS.bankLogoUrl}
                alt={DONATION_BANK_DETAILS.bankName}
                className="h-7 object-contain"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* QR Code Card */}
              <div className="md:col-span-5 bg-white rounded-2xl border border-gray-200 p-4 flex flex-col items-center text-center space-y-2.5">
                <div className="p-2.5 bg-white rounded-2xl border-2 border-dashed border-[#3447AA]/30 shadow-2xs">
                  <img
                    src={DONATION_BANK_DETAILS.qrCodeUrl}
                    alt="KPNS Official UPI QR Code"
                    className="w-40 h-40 object-contain mx-auto aspect-square block"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                  <QrcodeOutlined className="text-[#3447AA]" />
                  <span>Scan &amp; Pay ₹{feeBreakdown.totalAmount}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <a
                    href={upiWithAmountUrl}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#3447AA] hover:bg-[#283887] text-white text-[11px] font-bold transition sm:hidden"
                  >
                    <MobileOutlined />
                    Pay ₹{feeBreakdown.totalAmount} via UPI
                  </a>
                  <a
                    href={DONATION_BANK_DETAILS.qrCodeUrl}
                    download="KPNS-Payment-QR.png"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold transition"
                  >
                    <DownloadOutlined />
                    Save QR
                  </a>
                </div>
              </div>

              {/* Account Details */}
              <div className="md:col-span-7 space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-gray-500 font-medium">Account Name</span>
                  <span className="font-bold text-gray-900 break-words">
                    {DONATION_BANK_DETAILS.accountName}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-2">
                  <span className="text-gray-500 font-medium">Bank Name</span>
                  <span className="font-bold text-[#3447AA]">
                    {DONATION_BANK_DETAILS.bankName}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-gray-500 font-medium block">Account Number</span>
                    <span className="font-mono font-black text-sm text-gray-900">
                      {DONATION_BANK_DETAILS.accountNumber}
                    </span>
                  </div>
                  <Tooltip title={copiedField === 'Account Number' ? 'Copied!' : 'Copy'}>
                    <Button
                      size="small"
                      icon={
                        copiedField === 'Account Number' ? (
                          <CheckOutlined className="text-green-600" />
                        ) : (
                          <CopyOutlined />
                        )
                      }
                      onClick={() =>
                        handleCopy(DONATION_BANK_DETAILS.accountNumber, 'Account Number')
                      }
                    />
                  </Tooltip>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-gray-500 font-medium block">IFSC Code</span>
                    <span className="font-mono font-bold text-sm text-gray-900">
                      {DONATION_BANK_DETAILS.ifscCode}
                    </span>
                  </div>
                  <Tooltip title={copiedField === 'IFSC Code' ? 'Copied!' : 'Copy'}>
                    <Button
                      size="small"
                      icon={
                        copiedField === 'IFSC Code' ? (
                          <CheckOutlined className="text-green-600" />
                        ) : (
                          <CopyOutlined />
                        )
                      }
                      onClick={() => handleCopy(DONATION_BANK_DETAILS.ifscCode, 'IFSC Code')}
                    />
                  </Tooltip>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-gray-500 font-medium block">UPI ID</span>
                    <span className="font-mono font-bold text-sm text-[#3447AA] break-all">
                      {DONATION_BANK_DETAILS.upiId}
                    </span>
                  </div>
                  <Tooltip title={copiedField === 'UPI ID' ? 'Copied!' : 'Copy'}>
                    <Button
                      size="small"
                      icon={
                        copiedField === 'UPI ID' ? (
                          <CheckOutlined className="text-green-600" />
                        ) : (
                          <CopyOutlined />
                        )
                      }
                      onClick={() => handleCopy(DONATION_BANK_DETAILS.upiId, 'UPI ID')}
                    />
                  </Tooltip>
                </div>
              </div>
            </div>

            {/* Optional Transaction / UTR Reference */}
            <div className="pt-1">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                UPI Transaction / UTR Reference Number (Optional)
              </label>
              <Input
                size="large"
                placeholder="Enter UTR / Transaction ID if payment is already completed"
                value={paymentReference}
                onChange={(e) => onChangePaymentReference(e.target.value)}
                className="rounded-xl text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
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
          icon={<ArrowRightOutlined />}
          disabled={!paymentMode}
          onClick={onNext}
          className="bg-[#3447AA] hover:bg-[#283887] font-bold text-sm h-11 px-6 rounded-xl shadow-md flex items-center gap-2"
        >
          Proceed to Submission
        </Button>
      </div>
    </div>
  );
}
