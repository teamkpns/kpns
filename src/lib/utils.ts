import { Member, UserRole } from '@/types';
import { BLOOD_GROUPS, MEMBERSHIP_FEES, MEMBER_DUES_ALLOWED_COMMITTEE_ROLES } from '@/lib/constants';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface MembershipFeeBreakdown {
  year: number;
  joiningMonthNumber: number; // 1 - 12
  joiningMonthName: string;
  periodLabel: string;
  monthsCount: number;
  registrationFee: number;
  monthlySubscriptionFee: number;
  subscriptionTotal: number;
  totalAmount: number;
}

/**
 * Calculates KPNS membership registration + pro-rata monthly subscription fee
 * from the joining month through December of that year.
 */
export function calculateMembershipFeeBreakdown(date: Date = new Date()): MembershipFeeBreakdown {
  const validDate = isNaN(date.getTime()) ? new Date() : date;
  const year = validDate.getFullYear();
  const joiningMonthNumber = validDate.getMonth() + 1;
  const joiningMonthName = MONTH_NAMES[joiningMonthNumber - 1];
  const monthsCount = 12 - joiningMonthNumber + 1;
  const registrationFee = MEMBERSHIP_FEES.registrationFee;
  const monthlySubscriptionFee = MEMBERSHIP_FEES.monthlySubscriptionFee;
  const subscriptionTotal = monthsCount * monthlySubscriptionFee;
  const totalAmount = registrationFee + subscriptionTotal;
  const periodLabel =
    joiningMonthNumber === 12
      ? `December ${year}`
      : `${joiningMonthName} – December ${year}`;

  return {
    year,
    joiningMonthNumber,
    joiningMonthName,
    periodLabel,
    monthsCount,
    registrationFee,
    monthlySubscriptionFee,
    subscriptionTotal,
    totalAmount,
  };
}

/**
 * Normalizes Aadhaar numbers that may arrive in Excel/CSV scientific notation
 * (e.g. "2.68235E+11") or with spaces/dashes into a clean digit string.
 */
export function normalizeAadhaar(aadhaar?: string | number | null): string {
  if (aadhaar === undefined || aadhaar === null) return '';
  let raw = String(aadhaar).trim();
  if (!raw) return '';

  // Handle scientific notation like "2.68235E+11" or "2.68235e11"
  const sciMatch = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (sciMatch) {
    const [, sign, intPart, fracPart = '', expStr] = sciMatch;
    if (sign !== '-') {
      const exp = parseInt(expStr, 10);
      const digits = intPart + fracPart;
      if (!isNaN(exp) && exp >= 0 && exp <= 20) {
        const totalIntDigits = intPart.length + exp;
        if (totalIntDigits >= digits.length) {
          raw = digits.padEnd(totalIntDigits, '0');
        } else {
          // Truncate any fractional part beyond integer digits
          raw = digits.slice(0, totalIntDigits);
        }
      }
    }
  }

  return raw.replace(/\D/g, '');
}

/**
 * Formats a normalized Aadhaar number into "1234 5678 9012"
 */
export function formatAadhaar(aadhaar?: string | number | null): string {
  const clean = normalizeAadhaar(aadhaar);
  if (!clean) return 'Not Provided';
  return clean.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * Returns true if the email is empty or a placeholder like "userxx@kpns.in"
 */
export function isInvalidEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return true;
  const trimmed = email.trim();
  if (!trimmed) return true;
  if (/^user\w*@kpns\.in$/i.test(trimmed)) return true;
  return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Normalizes blood group strings like "B+ VE" -> "B+"
 */
export function normalizeBloodGroup(bloodGroup?: string | null): string {
  if (!bloodGroup || typeof bloodGroup !== 'string') return '';
  return bloodGroup.trim().replace(/\s*ve$/i, '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Returns true if the blood group is empty, "K", or not a valid blood group
 */
export function isInvalidBloodGroup(bloodGroup?: string | null): boolean {
  const norm = normalizeBloodGroup(bloodGroup);
  if (!norm || norm === 'K') return true;
  return !BLOOD_GROUPS.includes(norm);
}

/**
 * Returns true if the DOB is empty, invalid, or the placeholder "01-01-1934" / "1934-01-01"
 */
export function isInvalidDob(dob?: string | null): boolean {
  if (!dob || typeof dob !== 'string') return true;
  const trimmed = dob.trim();
  if (!trimmed) return true;
  if (
    trimmed.startsWith('1934-01-01') ||
    trimmed === '01-01-1934' ||
    trimmed === '01/01/1934' ||
    trimmed === '1934/01/01'
  ) {
    return true;
  }
  const d = new Date(trimmed);
  return isNaN(d.getTime());
}

export interface ProfileFieldIssue {
  key: keyof Member;
  label: string;
  message: string;
  reason: 'missing' | 'invalid';
}

/**
 * Returns structured list of missing or invalid profile fields.
 */
export function getProfileFieldIssues(data: Partial<Member>): ProfileFieldIssue[] {
  const issues: ProfileFieldIssue[] = [];
  const checkText = (key: keyof Member, label: string) => {
    const val = data[key];
    if (!val || typeof val !== 'string' || val.trim().length === 0) {
      issues.push({ key, label, message: `${label} missing`, reason: 'missing' });
    }
  };

  checkText('name', 'Member Name');
  checkText('fatherName', "Father's Name");
  checkText('whatsapp', 'WhatsApp Number');

  if (!data.email || !data.email.trim()) {
    issues.push({ key: 'email', label: 'Email ID', message: 'Email ID missing', reason: 'missing' });
  } else if (isInvalidEmail(data.email)) {
    issues.push({
      key: 'email',
      label: 'Email ID',
      message: 'Email ID invalid (needs update)',
      reason: 'invalid',
    });
  }

  if (!data.bloodGroup || !data.bloodGroup.trim()) {
    issues.push({
      key: 'bloodGroup',
      label: 'Blood Group',
      message: 'Blood Group missing',
      reason: 'missing',
    });
  } else if (isInvalidBloodGroup(data.bloodGroup)) {
    issues.push({
      key: 'bloodGroup',
      label: 'Blood Group',
      message: 'Blood Group invalid (needs update)',
      reason: 'invalid',
    });
  }

  if (!data.dob || !data.dob.trim()) {
    issues.push({
      key: 'dob',
      label: 'Date of Birth',
      message: 'Date of Birth missing',
      reason: 'missing',
    });
  } else if (isInvalidDob(data.dob)) {
    issues.push({
      key: 'dob',
      label: 'Date of Birth',
      message: 'Date of Birth invalid (needs update)',
      reason: 'invalid',
    });
  }

  const cleanAadhaar = normalizeAadhaar(data.aadhaar);
  if (!cleanAadhaar) {
    issues.push({
      key: 'aadhaar',
      label: 'Aadhaar Number',
      message: 'Aadhaar Number missing',
      reason: 'missing',
    });
  } else if (cleanAadhaar.length !== 12) {
    issues.push({
      key: 'aadhaar',
      label: 'Aadhaar Number',
      message: 'Aadhaar Number invalid (12 digits required)',
      reason: 'invalid',
    });
  }

  checkText('villageTown', 'Village / Town');
  checkText('district', 'District');
  checkText('postOffice', 'Post Office');
  checkText('policeStation', 'Police Station');
  checkText('city', 'City');
  checkText('state', 'State');
  checkText('pincode', 'Pincode');

  return issues;
}

/**
 * Calculates profile completion percentage and list of missing/invalid fields.
 */
export function calculateProfileCompletion(data: Partial<Member>): {
  score: number;
  missingFields: string[];
} {
  const weights: Record<string, number> = {
    name: 10,
    fatherName: 10,
    whatsapp: 15,
    email: 10,
    bloodGroup: 10,
    dob: 10,
    aadhaar: 10,
    villageTown: 8,
    district: 5,
    postOffice: 4,
    policeStation: 4,
    city: 4,
    state: 5,
    pincode: 5,
  };

  const issues = getProfileFieldIssues(data);
  const issueKeys = new Set<string>(issues.map((i) => i.key));

  let currentScore = 0;
  let totalPossible = 0;

  for (const [key, weight] of Object.entries(weights)) {
    totalPossible += weight;
    if (!issueKeys.has(key)) {
      currentScore += weight;
    }
  }

  const score = Math.min(100, Math.round((currentScore / totalPossible) * 100));
  const missingFields = issues.map((i) => i.message);

  return { score, missingFields };
}

/**
 * Masks Aadhaar number to XXXX XXXX 1234 (handles scientific notation)
 */
export function maskAadhaar(aadhaar?: string | number | null): string {
  const clean = normalizeAadhaar(aadhaar);
  if (!clean) return 'Not Provided';
  if (clean.length < 4) return clean;
  const lastFour = clean.slice(-4);
  return `XXXX XXXX ${lastFour}`;
}

/**
 * Formats date into DD-MM-YYYY or readable string
 */
export function formatDate(dateString?: string): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  } catch {
    return dateString;
  }
}

/**
 * Evaluates password strength
 */
export function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: 'None', color: '#E5E7EB' };
  let strength = 0;

  if (password.length >= 6) strength += 25;
  if (password.length >= 10) strength += 15;
  if (/[A-Z]/.test(password)) strength += 20;
  if (/[0-9]/.test(password)) strength += 20;
  if (/[^A-Za-z0-9]/.test(password)) strength += 20;

  const score = Math.min(100, strength);

  if (score < 40) return { score, label: 'Weak', color: '#DC2626' };
  if (score < 70) return { score, label: 'Moderate', color: '#F59E0B' };
  return { score, label: 'Strong', color: '#16A34A' };
}

/**
 * Group members by birthday timelines
 */
export function getBirthdayGroups(members: Member[]) {
  // Use simulated current date (e.g. 2026-09-02) or system date
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-indexed
  const currentDay = now.getDate();

  const today: Member[] = [];
  const thisWeek: Member[] = [];
  const thisMonth: Member[] = [];

  members.forEach((m) => {
    if (!m.dob) return;
    const birthDate = new Date(m.dob);
    if (isNaN(birthDate.getTime())) return;

    const bMonth = birthDate.getMonth();
    const bDay = birthDate.getDate();

    if (bMonth === currentMonth) {
      if (bDay === currentDay) {
        today.push(m);
      }
      const dayDiff = bDay - currentDay;
      if (dayDiff >= 0 && dayDiff <= 7) {
        thisWeek.push(m);
      }
      thisMonth.push(m);
    }
  });

  return { today, thisWeek, thisMonth };
}

/**
 * Generates initial User ID and Member ID
 */
export function generateSuggestedMemberId(fromNo: string, name: string): {
  memberId: string;
  userId: string;
} {
  const cleanName = (name || 'Member').trim().toUpperCase().replace(/[^A-Z]/g, '');
  const initials = cleanName.slice(0, 2) || 'KP';
  const cleanFromNo = (fromNo || '00').padStart(2, '0');
  const yearSuffix = new Date().getFullYear().toString().slice(-2);

  const memberId = `KPNS${cleanFromNo}${initials}${yearSuffix}`;
  const userId = `${cleanName.slice(0, 5)}${cleanFromNo}`;

  return { memberId, userId };
}

/**
 * Resolves the live committeeRole for the current user from the members list
 */
export function getEffectiveCommitteeRole(
  currentUser: Member | null | undefined,
  members: Member[] = []
): string | undefined {
  if (!currentUser) return undefined;
  const liveMember = members.find(
    (m) =>
      (currentUser.memberId && m.memberId?.toLowerCase() === currentUser.memberId.toLowerCase()) ||
      (currentUser.id && m.id === currentUser.id) ||
      (currentUser.userId && m.userId?.toLowerCase() === currentUser.userId.toLowerCase())
  );
  return (liveMember?.committeeRole ?? currentUser.committeeRole)?.trim() || undefined;
}

/**
 * Checks whether the current user can view Committee-level tools
 * (All Member Dues and Reports & Analytics).
 * Allowed: Admin / Superadmin, plus Managing Committee members
 * (President & General Secretary, Administrative Office Bearers, Executive Committee Members).
 */
export function hasMemberDuesAccess(
  currentUser: Member | null | undefined,
  currentRole: UserRole | string | null | undefined,
  members: Member[] = []
): boolean {
  if (!currentUser) return false;
  if (currentRole === 'ADMIN' || currentRole === 'SUPERADMIN') return true;
  if (currentUser.role === 'ADMIN' || currentUser.role === 'SUPERADMIN') return true;

  const effectiveRole = getEffectiveCommitteeRole(currentUser, members);
  if (!effectiveRole) return false;

  const normalized = effectiveRole.toLowerCase();
  return MEMBER_DUES_ALLOWED_COMMITTEE_ROLES.some(
    (allowed) => allowed.toLowerCase() === normalized
  );
}

/**
 * Checks whether the current user can view the Reports & Analytics page.
 * Allowed: Admin / Superadmin, President & General Secretary,
 * Administrative Office Bearers, and Executive Committee Members.
 */
export function hasReportsAccess(
  currentUser: Member | null | undefined,
  currentRole: UserRole | string | null | undefined,
  members: Member[] = []
): boolean {
  return hasMemberDuesAccess(currentUser, currentRole, members);
}
