'use client';

import React from 'react';
import { Button, Checkbox } from 'antd';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckCircleFilled,
  FileProtectOutlined,
} from '@ant-design/icons';
import {
  MEMBERSHIP_TERMS,
  MEMBERSHIP_DECLARATION,
  type MembershipTermItem,
} from '@/lib/membership-terms';

export { MEMBERSHIP_TERMS, MEMBERSHIP_DECLARATION, type MembershipTermItem };

interface MembershipTermsStepProps {
  checkedTerms: Record<number, boolean>;
  onToggleTerm: (id: number, checked: boolean) => void;
  declarationChecked: boolean;
  onToggleDeclaration: (checked: boolean) => void;
  onBack: () => void;
  onNext: () => void;
}

export function MembershipTermsStep({
  checkedTerms,
  onToggleTerm,
  declarationChecked,
  onToggleDeclaration,
  onBack,
  onNext,
}: MembershipTermsStepProps) {
  const checkedCount = MEMBERSHIP_TERMS.filter((t) => checkedTerms[t.id]).length;
  const allTermsChecked = checkedCount === MEMBERSHIP_TERMS.length;
  const canProceed = allTermsChecked && declarationChecked;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-wide flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#3447AA] text-white text-xs flex items-center justify-center font-bold shrink-0">
              4
            </span>
            MEMBERSHIP TERMS &amp; CONDITIONS
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              allTermsChecked
                ? 'bg-green-100 text-green-700'
                : 'bg-[#FBEAEB] text-[#3447AA]'
            }`}
          >
            {allTermsChecked && <CheckCircleFilled />}
            {checkedCount} / {MEMBERSHIP_TERMS.length} Ticked
          </span>
        </div>
        <p className="text-sm font-bold text-[#3447AA] mt-1">
          সদস্যপদের আবেদন এবং শর্তাবলি
        </p>
      </div>

      {/* Instructions Box */}
      <div className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-gray-200 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <FileProtectOutlined className="text-[#3447AA] text-base mt-0.5 shrink-0" />
          <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
            <p className="text-gray-700 font-medium">
              Every applicant must read all the terms below and tick the box beside each one. An
              application with any box left unticked, will not be processed. An applicant who
              finds it difficult to read English may read the Bengali text or ask for it to be
              read out and explained.
            </p>
            <p className="text-gray-600 pt-2 border-t border-gray-200/80">
              প্রত্যেক আবেদনকারীকে নিচের সব শর্ত পড়ে প্রতিটির পাশের ঘরে টিক (✓) দিতে হবে। কোনো
              ঘর ফাঁকা থাকলে আবেদন বিবেচিত হবে না। ইংরেজি পড়তে অসুবিধা হলে আবেদনকারী বাংলা পাঠ
              পড়তে পারেন অথবা তা পড়ে শোনানো ও ব্যাখ্যা করার অনুরোধ করতে পারেন।
            </p>
          </div>
        </div>
      </div>

      {/* Part 1 — Terms and conditions */}
      <div className="space-y-3">
        <h3 className="text-sm sm:text-base font-extrabold text-gray-900 px-1">
          Part 1 — Terms and conditions / শর্তাবলি
        </h3>

        <div className="border border-gray-200 rounded-2xl overflow-hidden divide-y divide-gray-200">
          {MEMBERSHIP_TERMS.map((term) => {
            const isChecked = !!checkedTerms[term.id];
            return (
              <div
                key={term.id}
                onClick={() => onToggleTerm(term.id, !isChecked)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onToggleTerm(term.id, !isChecked);
                  }
                }}
                className={`flex items-start gap-3 sm:gap-4 p-4 transition cursor-pointer select-none ${
                  isChecked
                    ? 'bg-blue-50/40 hover:bg-blue-50/60'
                    : 'bg-white hover:bg-gray-50/80'
                }`}
              >
                <div
                  className="pt-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Checkbox
                    checked={isChecked}
                    onChange={(e) => onToggleTerm(term.id, e.target.checked)}
                    aria-label={term.title}
                  />
                </div>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                    {term.title}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                    {term.english}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed pt-1 border-t border-gray-100">
                    {term.bengali}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part 2 — Declaration */}
      <div className="space-y-3">
        <h3 className="text-sm sm:text-base font-extrabold text-gray-900 px-1">
          Part 2 — Declaration / ঘোষণা
        </h3>

        <div
          onClick={() => onToggleDeclaration(!declarationChecked)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              onToggleDeclaration(!declarationChecked);
            }
          }}
          className={`p-4 sm:p-5 rounded-2xl border transition cursor-pointer select-none ${
            declarationChecked
              ? 'bg-[#FBEAEB] border-[#3447AA]/40'
              : 'bg-[#FBEAEB]/70 border-pink-200 hover:bg-[#FBEAEB]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className="pt-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <Checkbox
                checked={declarationChecked}
                onChange={(e) => onToggleDeclaration(e.target.checked)}
                aria-label="Part 2 Declaration"
              />
            </div>
            <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
              <p className="font-semibold text-gray-900">
                {MEMBERSHIP_DECLARATION.english}
              </p>
              <p className="text-gray-800 pt-2 border-t border-pink-200/80">
                {MEMBERSHIP_DECLARATION.bengali}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Status Hint */}
      {!canProceed && (
        <p className="text-xs text-center text-gray-500">
          {!allTermsChecked
            ? `Please tick all ${MEMBERSHIP_TERMS.length} terms (${MEMBERSHIP_TERMS.length - checkedCount} remaining) and the declaration above to proceed.`
            : 'Please tick the Part 2 Declaration box above to proceed to payment.'}
        </p>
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
          disabled={!canProceed}
          onClick={onNext}
          className="bg-[#3447AA] hover:bg-[#283887] font-bold text-sm h-11 px-6 rounded-xl shadow-md flex items-center gap-2"
        >
          Proceed to Payment
        </Button>
      </div>
    </div>
  );
}
