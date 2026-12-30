'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { App, Button, Empty, Modal, Progress, Select, Tag } from 'antd';
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  ClockCircleFilled,
  CrownFilled,
  DownloadOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  GiftOutlined,
  HeartFilled,
  HistoryOutlined,
  PrinterOutlined,
  TeamOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { MemberLayout } from '@/components/layouts/MemberLayout';
import { PortalShellSkeleton } from '@/components/common/Skeletons';
import { usePortal } from '@/context/portal-context';
import { BLOOD_GROUPS, DEFAULT_CLUB_SETTINGS } from '@/lib/constants';
import {
  calculateProfileCompletion,
  formatDate,
  getEffectiveCommitteeRole,
  getProfileFieldIssues,
  hasReportsAccess,
  isInvalidBloodGroup,
  isInvalidDob,
  normalizeAadhaar,
  normalizeBloodGroup,
} from '@/lib/utils';

type ReportId =
  | 'all-members'
  | 'active-members'
  | 'pending-apps'
  | 'birthdays'
  | 'blood-groups'
  | 'locations'
  | 'admissions'
  | 'incomplete'
  | 'inactive-logins';

type InactivityFilter = '30' | '60' | '90' | '180' | 'NEVER' | 'ALL';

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

function escapeCsv(val: string | number | null | undefined): string {
  const s = val === undefined || val === null ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

function escapeHtml(val: string | number | null | undefined): string {
  const s = val === undefined || val === null ? '—' : String(val);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeVillage(v?: string | null): string {
  if (!v || !v.trim()) return 'Not Specified';
  return v.trim().replace(/\s+/g, ' ');
}

function getAdmissionYear(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.getFullYear();
}

function ReportsContent() {
  const { message } = App.useApp();
  const { currentUser, currentRole, members, applications, activityLogs, clubSettings } = usePortal();
  const isAdmin = currentRole === 'ADMIN' || currentRole === 'SUPERADMIN';
  const effectiveCommitteeRole = getEffectiveCommitteeRole(currentUser, members);
  const [activeReportModal, setActiveReportModal] = useState<ReportId | null>(null);
  const [inactivityFilter, setInactivityFilter] = useState<InactivityFilter>('30');

  // Parse login timestamps from activity logs as fallback when member.lastLogin is empty
  const latestLogLoginMap = useMemo(() => {
    const map = new Map<string, number>();
    const parseTs = (ts: string): number | null => {
      if (!ts) return null;
      const direct = new Date(ts);
      if (!isNaN(direct.getTime())) return direct.getTime();
      // Handle "DD-MM-YYYY HH:mm" format written by addActivityLog
      const match = ts.match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})$/);
      if (match) {
        const [, dd, mm, yyyy, hh, min] = match;
        const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min));
        if (!isNaN(d.getTime())) return d.getTime();
      }
      return null;
    };

    activityLogs.forEach((log) => {
      if (!log.memberId) return;
      if (!log.action?.toLowerCase().includes('logged in')) return;
      const ms = parseTs(log.timestamp);
      if (ms === null) return;
      const key = log.memberId.toUpperCase();
      const prev = map.get(key);
      if (!prev || ms > prev) map.set(key, ms);
    });
    return map;
  }, [activityLogs]);

  // Enrich every member once with live completion, normalized blood group, village, DOB, and admission year
  const enrichedMembers = useMemo(() => {
    return members.map((m) => {
      const completion = calculateProfileCompletion(m);
      const issues = getProfileFieldIssues(m);
      const validBlood = !isInvalidBloodGroup(m.bloodGroup);
      const bloodNorm = validBlood ? normalizeBloodGroup(m.bloodGroup) : 'Invalid / Missing';
      const validDob = !isInvalidDob(m.dob);
      const dobDate = validDob ? new Date(m.dob) : null;
      const birthMonth = dobDate ? dobDate.getMonth() : -1;
      const birthDay = dobDate ? dobDate.getDate() : -1;
      const village = normalizeVillage(m.villageTown);
      const admissionYear = getAdmissionYear(m.admissionDate);
      const cleanAadhaar = normalizeAadhaar(m.aadhaar);

      // Compute effective last login timestamp & days since login
      const rawLastLoginMs = m.lastLogin ? new Date(m.lastLogin).getTime() : NaN;
      const fallbackLogMs = latestLogLoginMap.get((m.memberId || '').toUpperCase());
      const effectiveLastLoginMs =
        !isNaN(rawLastLoginMs) && (!fallbackLogMs || rawLastLoginMs >= fallbackLogMs)
          ? rawLastLoginMs
          : fallbackLogMs ?? null;
      const effectiveLastLoginIso = effectiveLastLoginMs
        ? new Date(effectiveLastLoginMs).toISOString()
        : null;
      const daysSinceLogin = effectiveLastLoginMs
        ? Math.max(0, Math.floor((Date.now() - effectiveLastLoginMs) / (1000 * 60 * 60 * 24)))
        : null;

      return {
        ...m,
        liveScore: completion.score,
        liveIssues: issues,
        liveMissingLabels: completion.missingFields,
        bloodNorm,
        validBlood,
        validDob,
        birthMonth,
        birthDay,
        villageNorm: village,
        admissionYear,
        cleanAadhaar,
        effectiveLastLoginIso,
        effectiveLastLoginMs,
        daysSinceLogin,
      };
    });
  }, [members, latestLogLoginMap]);

  // 1. Active members
  const activeMembers = useMemo(
    () => enrichedMembers.filter((m) => m.status === 'ACTIVE'),
    [enrichedMembers]
  );

  // 2. Pending applications
  const pendingApps = useMemo(
    () => applications.filter((a) => a.status === 'PENDING'),
    [applications]
  );

  // 3. Valid birthdays sorted by Month -> Day
  const birthdayMembers = useMemo(
    () =>
      enrichedMembers
        .filter((m) => m.validDob)
        .sort((a, b) => a.birthMonth - b.birthMonth || a.birthDay - b.birthDay),
    [enrichedMembers]
  );

  const birthdayMonthCounts = useMemo(() => {
    const counts = Array(12).fill(0) as number[];
    birthdayMembers.forEach((m) => {
      if (m.birthMonth >= 0 && m.birthMonth < 12) counts[m.birthMonth] += 1;
    });
    return counts;
  }, [birthdayMembers]);

  // 4. Normalized blood group breakdown
  const bloodGroupStats = useMemo(() => {
    const map = new Map<string, number>();
    BLOOD_GROUPS.forEach((bg) => map.set(bg, 0));
    let invalidCount = 0;

    enrichedMembers.forEach((m) => {
      if (m.validBlood) {
        map.set(m.bloodNorm, (map.get(m.bloodNorm) || 0) + 1);
      } else {
        invalidCount += 1;
      }
    });

    const activeGroupsCount = Array.from(map.values()).filter((c) => c > 0).length;
    return {
      rows: BLOOD_GROUPS.map((bg) => ({ group: bg, count: map.get(bg) || 0 })),
      invalidCount,
      activeGroupsCount,
    };
  }, [enrichedMembers]);

  // 5. Location / Village breakdown (case-insensitive grouping)
  const villageStats = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    enrichedMembers.forEach((m) => {
      const key = m.villageNorm.toLowerCase();
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else map.set(key, { label: m.villageNorm, count: 1 });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [enrichedMembers]);

  // 6. Admission year breakdown
  const admissionStats = useMemo(() => {
    const map = new Map<number, number>();
    let unknownCount = 0;
    enrichedMembers.forEach((m) => {
      if (m.admissionYear) {
        map.set(m.admissionYear, (map.get(m.admissionYear) || 0) + 1);
      } else {
        unknownCount += 1;
      }
    });
    const sortedYears = Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    const rangeLabel =
      sortedYears.length === 0
        ? 'N/A'
        : sortedYears.length === 1
          ? String(sortedYears[0][0])
          : `${sortedYears[0][0]} - ${sortedYears[sortedYears.length - 1][0]}`;
    return {
      rows: sortedYears.map(([year, count]) => ({ year, count })),
      unknownCount,
      rangeLabel,
    };
  }, [enrichedMembers]);

  // 7. Incomplete / Invalid profiles (live score < 100%)
  const incompleteMembers = useMemo(
    () =>
      enrichedMembers
        .filter((m) => m.liveScore < 100)
        .sort((a, b) => a.liveScore - b.liveScore || a.name.localeCompare(b.name)),
    [enrichedMembers]
  );

  // 8. Long-time inactive / never logged in members
  const loginInactivityStats = useMemo(() => {
    let neverCount = 0;
    let over90Count = 0;
    let between30And89Count = 0;
    let recentCount = 0;

    enrichedMembers.forEach((m) => {
      if (m.daysSinceLogin === null) neverCount += 1;
      else if (m.daysSinceLogin >= 90) over90Count += 1;
      else if (m.daysSinceLogin >= 30) between30And89Count += 1;
      else recentCount += 1;
    });

    return {
      neverCount,
      over90Count,
      between30And89Count,
      recentCount,
      over30Total: neverCount + over90Count + between30And89Count,
    };
  }, [enrichedMembers]);

  const inactiveLoginMembers = useMemo(() => {
    return [...enrichedMembers]
      .filter((m) => {
        if (inactivityFilter === 'ALL') return true;
        if (inactivityFilter === 'NEVER') return m.daysSinceLogin === null;
        const threshold = Number(inactivityFilter);
        return m.daysSinceLogin === null || m.daysSinceLogin >= threshold;
      })
      .sort((a, b) => {
        if (a.daysSinceLogin === null && b.daysSinceLogin !== null) return -1;
        if (a.daysSinceLogin !== null && b.daysSinceLogin === null) return 1;
        return (b.daysSinceLogin || 0) - (a.daysSinceLogin || 0) || a.name.localeCompare(b.name);
      });
  }, [enrichedMembers, inactivityFilter]);

  const reportsList: Array<{
    id: ReportId;
    title: string;
    description: string;
    icon: React.ReactNode;
    count: string | number;
    tag: string;
    tagColor: string;
  }> = [
    {
      id: 'all-members',
      title: 'Member Master Report',
      description: 'Complete roster of all registered sangha members.',
      icon: <TeamOutlined className="text-[#3447AA]" />,
      count: enrichedMembers.length,
      tag: 'Full Register',
      tagColor: 'blue',
    },
    {
      id: 'active-members',
      title: 'Active Members List',
      description: 'Members with verified active status in good standing.',
      icon: <CheckCircleFilled className="text-green-500" />,
      count: activeMembers.length,
      tag: 'Verified',
      tagColor: 'success',
    },
    {
      id: 'pending-apps',
      title: 'Pending Applications',
      description: 'Online membership applications awaiting committee review.',
      icon: <ClockCircleFilled className="text-amber-500" />,
      count: pendingApps.length,
      tag: 'Action Req',
      tagColor: 'warning',
    },
    {
      id: 'birthdays',
      title: 'Birthday Calendar Report',
      description: 'Valid member birthdays sorted month-wise (excludes 01-01-1934).',
      icon: <GiftOutlined className="text-pink-500" />,
      count: birthdayMembers.length,
      tag: 'Celebrations',
      tagColor: 'magenta',
    },
    {
      id: 'blood-groups',
      title: 'Blood Group Directory',
      description: 'Normalized donor directory sorted by valid blood groups.',
      icon: <HeartFilled className="text-red-500" />,
      count: `${bloodGroupStats.activeGroupsCount} Groups`,
      tag: 'Emergency',
      tagColor: 'error',
    },
    {
      id: 'locations',
      title: 'Location & Village Report',
      description: 'Geographical distribution of members across villages.',
      icon: <EnvironmentOutlined className="text-indigo-500" />,
      count: `${villageStats.length} Villages`,
      tag: 'Demographics',
      tagColor: 'geekblue',
    },
    {
      id: 'admissions',
      title: 'Admission Year Analytics',
      description: 'Historical registration timeline of members by year.',
      icon: <CalendarOutlined className="text-purple-500" />,
      count: admissionStats.rangeLabel,
      tag: 'History',
      tagColor: 'purple',
    },
    {
      id: 'incomplete',
      title: 'Incomplete Profiles',
      description: 'Members with missing or invalid Email, Blood, DOB, or Aadhaar.',
      icon: <WarningFilled className="text-orange-500" />,
      count: incompleteMembers.length,
      tag: 'Needs Update',
      tagColor: 'orange',
    },
    {
      id: 'inactive-logins',
      title: 'Not Logged In Report',
      description: 'Members who have never logged in or not logged in for a long time.',
      icon: <HistoryOutlined className="text-rose-600" />,
      count: loginInactivityStats.over30Total,
      tag: 'Inactivity',
      tagColor: 'volcano',
    },
  ];

  // Build uniform tabular dataset per report (powers View, CSV Export, and Print cleanly)
  const buildReportData = (
    reportId: ReportId
  ): { title: string; headers: string[]; rows: Array<Array<string | number>> } => {
    switch (reportId) {
      case 'active-members':
        return {
          title: 'Active Members List',
          headers: ['Member ID', 'Form No', 'Name', 'Mobile', 'Email', 'Blood Group', 'Village', 'Status'],
          rows: activeMembers.map((m) => [
            m.memberId,
            m.fromNo || '—',
            m.name,
            m.whatsapp || '—',
            m.email || '—',
            m.bloodNorm,
            m.villageNorm,
            m.status,
          ]),
        };
      case 'pending-apps':
        return {
          title: 'Pending Membership Applications',
          headers: ['App ID', 'Applicant Name', "Father's Name", 'Mobile', 'Email', 'Blood Group', 'Applied Date', 'Status'],
          rows: pendingApps.map((a) => [
            a.id,
            a.name,
            a.fatherName || '—',
            a.whatsapp || '—',
            a.email || '—',
            a.bloodGroup || '—',
            formatDate(a.appliedDate),
            a.status,
          ]),
        };
      case 'birthdays':
        return {
          title: 'Birthday Calendar Report',
          headers: ['Month', 'Date of Birth', 'Member ID', 'Name', 'Mobile', 'Village'],
          rows: birthdayMembers.map((m) => [
            MONTH_NAMES[m.birthMonth],
            formatDate(m.dob),
            m.memberId,
            m.name,
            m.whatsapp || '—',
            m.villageNorm,
          ]),
        };
      case 'blood-groups':
        return {
          title: 'Blood Group Directory',
          headers: ['Blood Group', 'Member ID', 'Name', 'Mobile', 'Village', 'Status'],
          rows: [...enrichedMembers]
            .sort((a, b) => a.bloodNorm.localeCompare(b.bloodNorm) || a.name.localeCompare(b.name))
            .map((m) => [
              m.bloodNorm,
              m.memberId,
              m.name,
              m.whatsapp || '—',
              m.villageNorm,
              m.status,
            ]),
        };
      case 'locations':
        return {
          title: 'Location & Village Report',
          headers: ['Village / Town', 'District', 'Member ID', 'Name', 'Mobile', 'Pincode'],
          rows: [...enrichedMembers]
            .sort((a, b) => a.villageNorm.localeCompare(b.villageNorm) || a.name.localeCompare(b.name))
            .map((m) => [
              m.villageNorm,
              m.district || 'Purba Medinipur',
              m.memberId,
              m.name,
              m.whatsapp || '—',
              m.pincode || '—',
            ]),
        };
      case 'admissions':
        return {
          title: 'Admission Year Analytics',
          headers: ['Admission Year', 'Admission Date', 'Member ID', 'Form No', 'Name', 'Status'],
          rows: [...enrichedMembers]
            .sort((a, b) => (b.admissionYear || 0) - (a.admissionYear || 0) || a.name.localeCompare(b.name))
            .map((m) => [
              m.admissionYear ?? 'Unknown',
              formatDate(m.admissionDate),
              m.memberId,
              m.fromNo || '—',
              m.name,
              m.status,
            ]),
        };
      case 'incomplete':
        return {
          title: 'Incomplete / Invalid Profiles',
          headers: ['Member ID', 'Name', 'Mobile', 'Completion', 'Missing / Invalid Fields'],
          rows: incompleteMembers.map((m) => [
            m.memberId,
            m.name,
            m.whatsapp || '—',
            `${m.liveScore}%`,
            m.liveMissingLabels.join('; '),
          ]),
        };
      case 'inactive-logins':
        return {
          title: 'Not Logged In / Long-Time Inactive Members',
          headers: ['Member ID', 'Name', 'Mobile', 'Last Login', 'Days Since Login', 'Status'],
          rows: inactiveLoginMembers.map((m) => [
            m.memberId,
            m.name,
            m.whatsapp || '—',
            m.effectiveLastLoginIso ? formatDate(m.effectiveLastLoginIso) : 'Never Logged In',
            m.daysSinceLogin === null ? 'Never' : `${m.daysSinceLogin} days`,
            m.daysSinceLogin === null
              ? 'Never Logged In'
              : m.daysSinceLogin >= 90
                ? 'Inactive (90d+)'
                : m.daysSinceLogin >= 30
                  ? 'Inactive (30d+)'
                  : 'Active',
          ]),
        };
      case 'all-members':
      default:
        return {
          title: 'Member Master Report',
          headers: [
            'Member ID',
            'Form No',
            'Name',
            "Father's Name",
            'Mobile',
            'Email',
            'Blood Group',
            'DOB',
            'Village',
            'Status',
          ],
          rows: enrichedMembers.map((m) => [
            m.memberId,
            m.fromNo || '—',
            m.name,
            m.fatherName || '—',
            m.whatsapp || '—',
            m.email || '—',
            m.bloodNorm,
            m.validDob ? formatDate(m.dob) : 'Invalid / Missing',
            m.villageNorm,
            m.status,
          ]),
        };
    }
  };

  const handleExportCSV = (reportId: ReportId) => {
    const dataset = buildReportData(reportId);
    const lines = [
      dataset.headers.map(escapeCsv).join(','),
      ...dataset.rows.map((row) => row.map(escapeCsv).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `KPNS_${reportId}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success(`Exported ${dataset.title} (${dataset.rows.length} rows) to CSV!`);
  };

  const handlePrintReport = (reportId: ReportId) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const dataset = buildReportData(reportId);
    const clubEnglish = clubSettings?.clubNameEnglish || DEFAULT_CLUB_SETTINGS.clubNameEnglish;
    const clubBengali = clubSettings?.clubNameBengali || DEFAULT_CLUB_SETTINGS.clubNameBengali;

    const frameId = 'kpns-report-print-frame';
    const existing = document.getElementById(frameId);
    if (existing?.parentNode) existing.parentNode.removeChild(existing);

    const iframe = document.createElement('iframe');
    iframe.id = frameId;
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc || !iframe.contentWindow) return;

    const headerCells = dataset.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
    const bodyRows = dataset.rows.length
      ? dataset.rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
          )
          .join('')
      : `<tr><td colspan="${dataset.headers.length}" style="text-align:center;padding:18px;">No records found</td></tr>`;

    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>KPNS - ${escapeHtml(dataset.title)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: Arial, sans-serif; color: #111827; font-size: 10px; margin: 0; }
    .head { border-bottom: 2px solid #3447AA; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end; }
    .club { font-size: 14px; font-weight: 800; color: #3447AA; margin: 0; }
    .sub { font-size: 11px; font-weight: 700; margin: 2px 0 0; }
    .title { font-size: 13px; font-weight: 800; margin: 0; text-align: right; }
    .meta { font-size: 9px; color: #6B7280; margin-top: 2px; text-align: right; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #D1D5DB; padding: 5px 6px; text-align: left; vertical-align: top; }
    th { background: #EEF2FF; color: #1E2C78; font-weight: 700; font-size: 9px; text-transform: uppercase; }
    tr:nth-child(even) td { background: #F9FAFB; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <p class="club">${escapeHtml(clubEnglish)}</p>
      <p class="sub">${escapeHtml(clubBengali)}</p>
    </div>
    <div>
      <p class="title">${escapeHtml(dataset.title)}</p>
      <p class="meta">Total Records: ${dataset.rows.length} &bull; Generated: ${escapeHtml(formatDate(new Date().toISOString()))}</p>
    </div>
  </div>
  <table>
    <thead><tr>${headerCells}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 150);
  };

  const activeReportData = activeReportModal ? buildReportData(activeReportModal) : null;

  return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Link
                href={isAdmin ? '/admin/dashboard' : '/member/dashboard'}
                className="text-xs font-semibold text-gray-500 hover:text-[#3447AA] inline-flex items-center gap-1"
              >
                <ArrowLeftOutlined /> Back to {isAdmin ? 'Admin' : 'Member'} Dashboard
              </Link>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold uppercase">
                <CrownFilled className="text-amber-500" />
                {isAdmin ? 'Admin Access' : effectiveCommitteeRole || 'Committee Member'}
              </span>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#3447AA]">
              Statistical Insights
            </span>
            <h1 className="text-2xl font-black text-gray-900">Reports &amp; Analytics</h1>
            <p className="text-xs text-gray-500">
              Generate, print, and export accurate member statistics and data registries.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <Button
              icon={<PrinterOutlined />}
              onClick={() => handlePrintReport('all-members')}
              className="rounded-xl font-semibold text-xs h-9"
            >
              Print Report
            </Button>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={() => handleExportCSV('all-members')}
              className="bg-[#3447AA] font-bold text-xs h-9 rounded-xl shadow-xs"
            >
              Export All CSV
            </Button>
          </div>
        </div>

        {/* 8 Report Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {reportsList.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-xl shadow-2xs shrink-0">
                    {item.icon}
                  </div>
                  <Tag color={item.tagColor} className="rounded-full text-[10px] font-bold px-2 py-0.5 uppercase m-0">
                    {item.tag}
                  </Tag>
                </div>

                <div>
                  <h3 className="font-bold text-gray-900 text-sm">{item.title}</h3>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{item.description}</p>
                </div>

                <div className="pt-1">
                  <span className="text-xl font-black text-gray-900">{item.count}</span>
                </div>
              </div>

              {/* Action buttons: View | Print | Export */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveReportModal(item.id)}
                  className="text-[#3447AA] font-bold hover:underline py-1 px-1.5 inline-flex items-center gap-1 cursor-pointer"
                >
                  <EyeOutlined /> View
                </button>
                <span className="text-gray-300">•</span>
                <button
                  type="button"
                  onClick={() => handlePrintReport(item.id)}
                  className="text-gray-600 font-semibold hover:text-gray-900 py-1 px-1.5 cursor-pointer"
                >
                  Print
                </button>
                <span className="text-gray-300">•</span>
                <button
                  type="button"
                  onClick={() => handleExportCSV(item.id)}
                  className="text-gray-600 font-semibold hover:text-gray-900 py-1 px-1.5 cursor-pointer"
                >
                  Export
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Report View Modal */}
        <Modal
          title={
            activeReportData && (
              <div className="pr-6">
                <p className="font-black text-gray-900 text-base">
                  {activeReportData.title}
                </p>
                <p className="text-[11px] font-normal text-gray-500">
                  {activeReportData.rows.length} matching records
                </p>
              </div>
            )
          }
          open={!!activeReportModal}
          onCancel={() => setActiveReportModal(null)}
          centered
          width={860}
          style={{ maxWidth: 'calc(100vw - 24px)' }}
          destroyOnHidden
          footer={[
            <Button
              key="export"
              icon={<DownloadOutlined />}
              onClick={() => activeReportModal && handleExportCSV(activeReportModal)}
              className="rounded-xl font-semibold"
            >
              Export CSV
            </Button>,
            <Button
              key="print"
              icon={<PrinterOutlined />}
              type="primary"
              className="bg-[#3447AA] rounded-xl font-bold"
              onClick={() => activeReportModal && handlePrintReport(activeReportModal)}
            >
              Print
            </Button>,
            <Button key="close" onClick={() => setActiveReportModal(null)} className="rounded-xl">
              Close
            </Button>,
          ]}
        >
          {activeReportModal && activeReportData && (
            <div className="py-3 max-h-[65vh] overflow-y-auto space-y-4 text-xs">
              {/* Summary Analytics per Report */}
              {activeReportModal === 'blood-groups' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {bloodGroupStats.rows.map(({ group, count }) => (
                      <div
                        key={group}
                        className="bg-red-50 p-3 rounded-2xl border border-red-100 text-center"
                      >
                        <span className="text-xs font-black text-red-600">{group}</span>
                        <p className="text-lg font-black text-gray-900 mt-0.5">{count}</p>
                      </div>
                    ))}
                  </div>
                  {bloodGroupStats.invalidCount > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-amber-900 text-[11px] font-medium">
                      <strong>{bloodGroupStats.invalidCount}</strong> members have invalid or missing blood groups (e.g. &ldquo;K&rdquo;) and need profile updates.
                    </div>
                  )}
                </div>
              )}

              {activeReportModal === 'locations' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {villageStats.slice(0, 10).map((v) => (
                    <div
                      key={v.label}
                      className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-bold text-gray-800">
                        <span className="truncate">{v.label}</span>
                        <span className="text-[#3447AA]">{v.count}</span>
                      </div>
                      <Progress
                        percent={
                          enrichedMembers.length
                            ? Math.round((v.count / enrichedMembers.length) * 100)
                            : 0
                        }
                        showInfo={false}
                        strokeColor="#3447AA"
                        size="small"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeReportModal === 'admissions' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {admissionStats.rows.map(({ year, count }) => (
                      <div
                        key={year}
                        className="bg-purple-50 border border-purple-100 rounded-2xl p-3 text-center"
                      >
                        <span className="text-xs font-bold text-purple-700">{year}</span>
                        <p className="text-xl font-black text-gray-900 mt-0.5">{count}</p>
                        <p className="text-[10px] text-gray-500">admitted</p>
                      </div>
                    ))}
                  </div>
                  {admissionStats.unknownCount > 0 && (
                    <p className="text-[11px] text-gray-500">
                      {admissionStats.unknownCount} members have no recorded admission date.
                    </p>
                  )}
                </div>
              )}

              {activeReportModal === 'birthdays' && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {MONTH_NAMES.map((month, idx) => (
                    <div
                      key={month}
                      className={`rounded-xl p-2.5 text-center border ${
                        birthdayMonthCounts[idx] > 0
                          ? 'bg-pink-50 border-pink-200 text-pink-900'
                          : 'bg-gray-50 border-gray-100 text-gray-400'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase block">
                        {month.slice(0, 3)}
                      </span>
                      <span className="text-base font-black">
                        {birthdayMonthCounts[idx]}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeReportModal === 'inactive-logins' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-center">
                      <span className="text-[10px] font-bold uppercase text-rose-700">Never Logged In</span>
                      <p className="text-xl font-black text-rose-600 mt-0.5">
                        {loginInactivityStats.neverCount}
                      </p>
                    </div>
                    <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 text-center">
                      <span className="text-[10px] font-bold uppercase text-orange-700">90+ Days Ago</span>
                      <p className="text-xl font-black text-orange-600 mt-0.5">
                        {loginInactivityStats.over90Count}
                      </p>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
                      <span className="text-[10px] font-bold uppercase text-amber-700">30–89 Days Ago</span>
                      <p className="text-xl font-black text-amber-600 mt-0.5">
                        {loginInactivityStats.between30And89Count}
                      </p>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-2xl p-3 text-center">
                      <span className="text-[10px] font-bold uppercase text-green-700">Active (&lt;30 Days)</span>
                      <p className="text-xl font-black text-green-600 mt-0.5">
                        {loginInactivityStats.recentCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gray-50 p-3 rounded-2xl border border-gray-200/80">
                    <span className="text-xs font-semibold text-gray-600">
                      Filter by inactivity duration:
                    </span>
                    <Select
                      value={inactivityFilter}
                      onChange={setInactivityFilter}
                      className="w-full sm:w-56 text-xs"
                      options={[
                        { label: 'Never + 30+ Days Inactive', value: '30' },
                        { label: 'Never + 60+ Days Inactive', value: '60' },
                        { label: 'Never + 90+ Days Inactive', value: '90' },
                        { label: 'Never + 180+ Days Inactive', value: '180' },
                        { label: 'Never Logged In Only', value: 'NEVER' },
                        { label: 'All Members', value: 'ALL' },
                      ]}
                    />
                  </div>
                </div>
              )}

              {/* Responsive Report Table */}
              {activeReportData.rows.length === 0 ? (
                <div className="py-10 text-center border border-gray-100 rounded-2xl">
                  <Empty description="No records found for this report" />
                </div>
              ) : (
                <div className="border border-gray-200 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[600px]">
                    <thead className="bg-gray-50 text-gray-500 font-bold uppercase border-b border-gray-200">
                      <tr>
                        {activeReportData.headers.map((header) => (
                          <th key={header} className="py-2.5 px-3 whitespace-nowrap">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {activeReportData.rows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="hover:bg-gray-50/70">
                          {row.map((cell, cellIdx) => (
                            <td
                              key={cellIdx}
                              className={`py-2 px-3 ${
                                cellIdx === 0 ? 'font-bold text-[#3447AA]' : 'text-gray-800'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
  );
}

export default function AdminReportsPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const { currentUser, currentRole, members, isLoading } = usePortal();

  const isAdmin = currentRole === 'ADMIN' || currentRole === 'SUPERADMIN';
  const canViewReports = hasReportsAccess(currentUser, currentRole, members);

  useEffect(() => {
    if (!isLoading) {
      if (!currentUser) {
        router.replace(`/login?redirect=${encodeURIComponent('/admin/reports')}`);
      } else if (!canViewReports) {
        message.warning(
          'Access restricted: Only Admin and Managing Committee members can view Reports & Analytics.'
        );
        router.replace('/member/dashboard');
      }
    }
  }, [currentUser, isLoading, canViewReports, router, message]);

  if (isLoading || !currentUser || !canViewReports) {
    return <PortalShellSkeleton />;
  }

  if (isAdmin) {
    return (
      <AdminLayout>
        <ReportsContent />
      </AdminLayout>
    );
  }

  return (
    <MemberLayout>
      <ReportsContent />
    </MemberLayout>
  );
}
