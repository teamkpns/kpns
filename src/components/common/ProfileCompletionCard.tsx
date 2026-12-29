'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  App,
  Button,
  DatePicker,
  Drawer,
  Input,
  Modal,
  Progress,
  Select,
} from 'antd';
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CloseCircleOutlined,
  EnvironmentOutlined,
  HeartFilled,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  ThunderboltFilled,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import confetti from 'canvas-confetti';
import { BLOOD_GROUPS, INDIAN_STATES, KPNS_COLORS, WEST_BENGAL_DISTRICTS } from '@/lib/constants';
import {
  calculateProfileCompletion,
  getProfileFieldIssues,
  isInvalidBloodGroup,
  isInvalidDob,
  isInvalidEmail,
  normalizeAadhaar,
  normalizeBloodGroup,
  ProfileFieldIssue,
} from '@/lib/utils';
import { Member } from '@/types';

interface ProfileCompletionCardProps {
  score: number;
  missingFields: string[];
  member?: Partial<Member>;
  onUpdateMember?: (memberId: string, updatedFields: Partial<Member>) => void;
  editHref?: string;
  className?: string;
}

const getFieldIcon = (key: keyof Member) => {
  switch (key) {
    case 'email':
      return <MailOutlined />;
    case 'bloodGroup':
      return <HeartFilled className="text-red-500" />;
    case 'dob':
      return <CalendarOutlined />;
    case 'aadhaar':
      return <SafetyCertificateOutlined />;
    case 'whatsapp':
      return <PhoneOutlined />;
    case 'name':
    case 'fatherName':
      return <UserOutlined />;
    default:
      return <EnvironmentOutlined />;
  }
};

export const ProfileCompletionCard: React.FC<ProfileCompletionCardProps> = ({
  score,
  missingFields,
  member,
  onUpdateMember,
  editHref = '/member/profile',
  className = '',
}) => {
  const { message } = App.useApp();
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [focusedField, setFocusedField] = useState<keyof Member | null>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const issues: ProfileFieldIssue[] = useMemo(() => {
    if (member) return getProfileFieldIssues(member);
    return missingFields.map((msg, i) => ({
      key: (`field-${i}` as unknown) as keyof Member,
      label: msg.replace(/\s*(missing|invalid.*)$/i, '').trim() || msg,
      message: msg,
      reason: msg.toLowerCase().includes('invalid') ? 'invalid' : 'missing',
    }));
  }, [member, missingFields]);

  const effectiveScore = member ? calculateProfileCompletion(member).score : score;
  const isComplete = effectiveScore === 100 || issues.length === 0;
  const canQuickEdit = !!member?.memberId && !!onUpdateMember;

  const openQuickEdit = (fieldKey?: keyof Member) => {
    if (!canQuickEdit || !member) return;
    const initial: Record<string, any> = {};
    issues.forEach((issue) => {
      const k = issue.key;
      if (k === 'email') {
        initial[k] = isInvalidEmail(member.email) ? '' : member.email || '';
      } else if (k === 'bloodGroup') {
        initial[k] = isInvalidBloodGroup(member.bloodGroup)
          ? ''
          : normalizeBloodGroup(member.bloodGroup);
      } else if (k === 'dob') {
        initial[k] =
          member.dob && !isInvalidDob(member.dob) ? dayjs(member.dob) : null;
      } else if (k === 'aadhaar') {
        const clean = normalizeAadhaar(member.aadhaar);
        initial[k] = clean.length === 12 ? clean : '';
      } else {
        initial[k] = (member[k] as string) || '';
      }
    });
    setDraft(initial);
    setErrors({});
    setFocusedField(fieldKey || null);
    setQuickEditOpen(true);
  };

  // Compute live preview score while filling out Quick Edit
  const previewScore = useMemo(() => {
    if (!member) return effectiveScore;
    const merged: Partial<Member> = { ...member };
    issues.forEach((issue) => {
      const k = issue.key;
      if (k === 'dob') {
        const val = draft[k] as Dayjs | null | undefined;
        merged.dob = val && dayjs.isDayjs(val) ? val.format('YYYY-MM-DD') : '';
      } else {
        (merged as any)[k] = draft[k] ?? '';
      }
    });
    return calculateProfileCompletion(merged).score;
  }, [member, issues, draft, effectiveScore]);

  const handleSaveQuickEdit = () => {
    if (!member?.memberId || !onUpdateMember) return;
    const nextErrors: Record<string, string> = {};
    const updates: Partial<Member> = {};

    issues.forEach((issue) => {
      const k = issue.key;
      if (k === 'email') {
        const val = String(draft.email || '').trim();
        if (val) {
          if (isInvalidEmail(val)) {
            nextErrors.email =
              'Please enter a valid personal email (placeholder user*@kpns.in is not allowed).';
          } else {
            updates.email = val;
          }
        }
      } else if (k === 'bloodGroup') {
        const val = String(draft.bloodGroup || '').trim();
        if (val) {
          if (isInvalidBloodGroup(val)) {
            nextErrors.bloodGroup = 'Please choose a valid blood group.';
          } else {
            updates.bloodGroup = normalizeBloodGroup(val);
          }
        }
      } else if (k === 'dob') {
        const val = draft.dob as Dayjs | null | undefined;
        if (val && dayjs.isDayjs(val)) {
          const formatted = val.format('YYYY-MM-DD');
          if (isInvalidDob(formatted)) {
            nextErrors.dob = '01-01-1934 is a placeholder date. Please select your real DOB.';
          } else {
            updates.dob = formatted;
          }
        }
      } else if (k === 'aadhaar') {
        const val = normalizeAadhaar(draft.aadhaar);
        if (val) {
          if (val.length !== 12) {
            nextErrors.aadhaar = 'Aadhaar number must be exactly 12 digits.';
          } else {
            updates.aadhaar = val;
          }
        }
      } else if (k === 'whatsapp') {
        const val = String(draft.whatsapp || '').replace(/\D/g, '');
        if (val) {
          if (val.length !== 10) {
            nextErrors.whatsapp = 'WhatsApp number must be 10 digits.';
          } else {
            updates.whatsapp = val;
          }
        }
      } else {
        const val = String(draft[k] || '').trim();
        if (val) {
          (updates as any)[k] = val;
        }
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      message.warning('Please fix the highlighted fields before saving.');
      return;
    }

    if (Object.keys(updates).length === 0) {
      message.info('Fill in at least one field to update your profile.');
      return;
    }

    setSaving(true);
    setTimeout(() => {
      onUpdateMember(member.memberId!, updates);
      const updatedMember = { ...member, ...updates };
      const { score: newScore } = calculateProfileCompletion(updatedMember);
      setSaving(false);
      setQuickEditOpen(false);
      message.success('Profile details updated successfully!');
      if (newScore === 100) {
        try {
          confetti({
            particleCount: 70,
            spread: 65,
            origin: { y: 0.6 },
            colors: ['#16A34A', '#3447AA', '#FBEAEB', '#F59E0B'],
          });
        } catch {
          // ignore
        }
      }
    }, 350);
  };

  const renderFieldInput = (issue: ProfileFieldIssue) => {
    const k = issue.key;
    const isFocused = focusedField === k;
    const err = errors[k];

    return (
      <div
        key={String(k)}
        className={`rounded-2xl p-3.5 sm:p-4 border transition ${
          err
            ? 'border-red-300 bg-red-50/40'
            : isFocused
              ? 'border-[#3447AA] bg-blue-50/30 ring-2 ring-[#3447AA]/10'
              : 'border-gray-200 bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <label className="text-xs font-extrabold text-gray-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#FBEAEB] text-[#3447AA] flex items-center justify-center text-xs shrink-0">
              {getFieldIcon(k)}
            </span>
            <span>{issue.label}</span>
          </label>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
              issue.reason === 'invalid'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {issue.reason === 'invalid' ? 'Invalid' : 'Missing'}
          </span>
        </div>

        {/* Blood Group — interactive pill selector grid */}
        {k === 'bloodGroup' && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const selected = draft.bloodGroup === bg;
                return (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, bloodGroup: bg }));
                      setErrors((prev) => ({ ...prev, bloodGroup: '' }));
                    }}
                    className={`h-10 rounded-xl font-black text-xs sm:text-sm border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
                      selected
                        ? 'bg-red-600 border-red-600 text-white shadow-sm scale-[1.03]'
                        : 'bg-gray-50 border-gray-200 text-gray-800 hover:border-red-300 hover:bg-red-50/60'
                    }`}
                  >
                    <span>{bg}</span>
                  </button>
                );
              })}
            </div>
            {issue.reason === 'invalid' && member?.bloodGroup && (
              <p className="text-[11px] text-rose-600">
                Current value <strong>&ldquo;{member.bloodGroup}&rdquo;</strong> is invalid. Tap your real blood group.
              </p>
            )}
          </div>
        )}

        {/* Email ID */}
        {k === 'email' && (
          <div className="space-y-1">
            <Input
              size="large"
              type="email"
              prefix={<MailOutlined className="text-gray-400" />}
              placeholder="yourname@gmail.com"
              value={draft.email ?? ''}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, email: e.target.value }));
                setErrors((prev) => ({ ...prev, email: '' }));
              }}
              className="rounded-xl text-sm"
            />
            {issue.reason === 'invalid' && member?.email && (
              <p className="text-[11px] text-rose-600">
                Placeholder <strong>{member.email}</strong> cannot be used. Enter your real email address.
              </p>
            )}
          </div>
        )}

        {/* Date of Birth */}
        {k === 'dob' && (
          <div className="space-y-1">
            <DatePicker
              size="large"
              format="DD-MM-YYYY"
              placeholder="Select your real Date of Birth"
              value={draft.dob || null}
              disabledDate={(current) => current && current > dayjs()}
              onChange={(date) => {
                setDraft((prev) => ({ ...prev, dob: date }));
                setErrors((prev) => ({ ...prev, dob: '' }));
              }}
              className="w-full rounded-xl"
            />
            {issue.reason === 'invalid' && (
              <p className="text-[11px] text-rose-600">
                Placeholder date <strong>01-01-1934</strong> is invalid. Please pick your actual birth date.
              </p>
            )}
          </div>
        )}

        {/* Aadhaar Number */}
        {k === 'aadhaar' && (
          <div className="space-y-1">
            <Input
              size="large"
              inputMode="numeric"
              maxLength={12}
              prefix={<SafetyCertificateOutlined className="text-gray-400" />}
              placeholder="Enter 12-digit Aadhaar number"
              value={draft.aadhaar ?? ''}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                setDraft((prev) => ({ ...prev, aadhaar: digits }));
                setErrors((prev) => ({ ...prev, aadhaar: '' }));
              }}
              className="rounded-xl font-mono tracking-wider text-sm"
            />
            <p className="text-[11px] text-gray-500">
              {String(draft.aadhaar || '').length}/12 digits • Stored securely &amp; masked on portal
            </p>
          </div>
        )}

        {/* District */}
        {k === 'district' && (
          <Select
            size="large"
            showSearch
            placeholder="Select District"
            value={draft.district || undefined}
            onChange={(val) => setDraft((prev) => ({ ...prev, district: val }))}
            options={WEST_BENGAL_DISTRICTS.map((d) => ({ label: d, value: d }))}
            className="w-full"
          />
        )}

        {/* State */}
        {k === 'state' && (
          <Select
            size="large"
            showSearch
            placeholder="Select State"
            value={draft.state || undefined}
            onChange={(val) => setDraft((prev) => ({ ...prev, state: val }))}
            options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
            className="w-full"
          />
        )}

        {/* Generic text inputs */}
        {!['bloodGroup', 'email', 'dob', 'aadhaar', 'district', 'state'].includes(String(k)) && (
          <Input
            size="large"
            placeholder={`Enter ${issue.label}`}
            maxLength={k === 'whatsapp' ? 10 : k === 'pincode' ? 6 : undefined}
            value={draft[k] ?? ''}
            onChange={(e) => {
              const raw = e.target.value;
              const val =
                k === 'whatsapp' || k === 'pincode' ? raw.replace(/\D/g, '') : raw;
              setDraft((prev) => ({ ...prev, [k]: val }));
              setErrors((prev) => ({ ...prev, [k]: '' }));
            }}
            className="rounded-xl text-sm"
          />
        )}

        {err && (
          <p className="text-[11px] text-red-600 font-semibold mt-1.5 flex items-center gap-1">
            <CloseCircleOutlined />
            <span>{err}</span>
          </p>
        )}
      </div>
    );
  };

  const quickEditContent = (
    <div className="space-y-4">
      {/* Live progress header */}
      <div className="bg-gradient-to-r from-[#3447AA] to-[#202E7A] text-white rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
              Live Profile Score
            </p>
            <p className="text-2xl font-black leading-tight">{previewScore}%</p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">
            <ThunderboltFilled className="text-amber-300" />
            {previewScore === 100 ? 'Ready for 100%!' : `${issues.length} fields to fix`}
          </span>
        </div>
        <Progress
          percent={previewScore}
          showInfo={false}
          strokeColor={{ '0%': '#F472B6', '100%': '#4ADE80' }}
          railColor="rgba(255,255,255,0.2)"
        />
      </div>

      {/* Field inputs */}
      <div className="space-y-3 max-h-[52vh] overflow-y-auto pr-1">
        {issues.map(renderFieldInput)}
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2 border-t border-gray-100">
        <Button
          size="large"
          onClick={() => setQuickEditOpen(false)}
          className="rounded-xl font-semibold text-xs sm:text-sm h-11"
        >
          Later
        </Button>
        <Button
          type="primary"
          size="large"
          loading={saving}
          icon={<CheckCircleFilled />}
          onClick={handleSaveQuickEdit}
          className="bg-[#3447AA] hover:bg-[#283887] rounded-xl font-bold text-xs sm:text-sm h-11 shadow-md"
        >
          Save &amp; Update
        </Button>
      </div>
    </div>
  );

  return (
    <div
      className={`bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-sm relative overflow-hidden ${className}`}
    >
      {/* Top summary row */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA]">
            Profile Completion
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <h3 className="text-2xl sm:text-3xl font-black text-gray-900">
              {effectiveScore}%
            </h3>
            {!isComplete && (
              <span
                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                  effectiveScore >= 80
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {effectiveScore >= 80 ? 'Almost there!' : 'Action needed'}
              </span>
            )}
          </div>
        </div>
        <div className="w-12 h-12 flex items-center justify-center shrink-0">
          <Progress
            type="circle"
            percent={effectiveScore}
            size={48}
            strokeColor={
              effectiveScore === 100
                ? '#16A34A'
                : effectiveScore >= 80
                  ? KPNS_COLORS.primary
                  : effectiveScore >= 50
                    ? '#F59E0B'
                    : '#DC2626'
            }
            format={() =>
              effectiveScore === 100 ? (
                <CheckCircleFilled className="text-green-600 text-lg" />
              ) : (
                <span className="text-[10px] font-black text-gray-700">
                  {issues.length}
                </span>
              )
            }
          />
        </div>
      </div>

      {/* Progress Bar */}
      <Progress
        percent={effectiveScore}
        strokeColor={
          effectiveScore === 100
            ? '#16A34A'
            : {
                '0%': '#3447AA',
                '100%': '#5B6ED4',
              }
        }
        showInfo={false}
        className="mb-3"
      />

      {isComplete ? (
        <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200/70 px-3.5 py-2.5 rounded-2xl text-xs font-semibold">
          <CheckCircleFilled className="text-sm shrink-0" />
          <span>Your profile is 100% complete and up to date!</span>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gray-600">
            {issues.length} information {issues.length === 1 ? 'field' : 'fields'} remaining / invalid — tap any badge to update:
          </p>

          {/* Interactive Missing / Invalid Field Chips */}
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-0.5">
            {issues.map((issue, index) => {
              const isInvalid = issue.reason === 'invalid';
              const chipClass = `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer active:scale-95 ${
                isInvalid
                  ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              }`;

              if (canQuickEdit) {
                return (
                  <button
                    key={`${String(issue.key)}-${index}`}
                    type="button"
                    onClick={() => openQuickEdit(issue.key)}
                    className={chipClass}
                  >
                    <WarningOutlined
                      className={isInvalid ? 'text-rose-500' : 'text-amber-500'}
                    />
                    <span>{issue.message}</span>
                  </button>
                );
              }

              return (
                <span key={`${String(issue.key)}-${index}`} className={chipClass}>
                  <WarningOutlined
                    className={isInvalid ? 'text-rose-500' : 'text-amber-500'}
                  />
                  <span>{issue.message}</span>
                </span>
              );
            })}
          </div>

          {canQuickEdit ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <Button
                type="primary"
                block
                icon={<ThunderboltFilled />}
                onClick={() => openQuickEdit()}
                className="bg-[#3447AA] hover:bg-[#283887] font-bold text-xs h-10 rounded-xl flex items-center justify-center shadow-xs"
              >
                Quick Fill Missing Details
              </Button>
              <Link href={editHref} className="block">
                <Button
                  block
                  icon={<ArrowRightOutlined />}
                  className="font-semibold text-xs h-10 rounded-xl flex items-center justify-center border-gray-200 text-gray-700"
                >
                  Open Full Profile
                </Button>
              </Link>
            </div>
          ) : (
            <Link href={editHref} className="block pt-1">
              <Button
                type="primary"
                block
                icon={<ArrowRightOutlined />}
                className="bg-[#3447AA] hover:bg-[#283887] font-semibold text-xs h-10 rounded-xl flex items-center justify-center"
              >
                Complete Profile
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Mobile Bottom Sheet Drawer */}
      {isMobile ? (
        <Drawer
          open={quickEditOpen}
          onClose={() => setQuickEditOpen(false)}
          placement="bottom"
          size="auto"
          destroyOnHidden
          title={
            <div className="text-sm font-black text-gray-900">
              Complete Your Profile
            </div>
          }
          styles={{
            body: { padding: '12px 16px 20px' },
            wrapper: { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
          }}
        >
          {quickEditContent}
        </Drawer>
      ) : (
        <Modal
          open={quickEditOpen}
          onCancel={() => setQuickEditOpen(false)}
          footer={null}
          centered
          width={560}
          destroyOnHidden
          title={
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#3447AA]">
                Interactive Quick Update
              </span>
              <h3 className="text-lg font-black text-gray-900">
                Complete Your Personal Details
              </h3>
            </div>
          }
        >
          <div className="pt-2">{quickEditContent}</div>
        </Modal>
      )}
    </div>
  );
};
