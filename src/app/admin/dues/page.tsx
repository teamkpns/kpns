'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  App,
  Button,
  Empty,
  Input,
  Modal,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  ArrowLeftOutlined,
  CrownFilled,
  DownloadOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { MemberLayout } from '@/components/layouts/MemberLayout';
import { usePortal } from '@/context/portal-context';
import { getEffectiveCommitteeRole, hasMemberDuesAccess } from '@/lib/utils';
import {
  AllMemberDuesSnapshot,
  DuesCategory,
  EventCatalogEntry,
  fetchAndComputeAllMemberDues,
  MemberDueItem,
  MemberDuesSummary,
} from '@/lib/member-dues';

type DuesStatusFilter = 'ALL' | 'DUE' | 'CLEARED';

interface EventStatementRow extends EventCatalogEntry {
  totalDue: number;
  dueMembersCount: number;
  applicableMembersCount: number;
  items: MemberDueItem[];
}

function MemberDuesContent() {
  const { message } = App.useApp();
  const { currentUser, currentRole, members } = usePortal();

  const isAdmin = currentRole === 'ADMIN' || currentRole === 'SUPERADMIN';
  const effectiveCommitteeRole = getEffectiveCommitteeRole(currentUser, members);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AllMemberDuesSnapshot | null>(null);

  // Filters & view state
  const [activeView, setActiveView] = useState<'members' | 'events'>('members');
  const [statusFilter, setStatusFilter] = useState<DuesStatusFilter>('ALL');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Member breakdown modal
  const [selectedMember, setSelectedMember] = useState<MemberDuesSummary | null>(null);

  // Event / Subscription full member list modal
  const [selectedEventRow, setSelectedEventRow] = useState<EventStatementRow | null>(null);
  const [eventModalSearch, setEventModalSearch] = useState('');
  const [eventModalStatus, setEventModalStatus] = useState<DuesStatusFilter>('ALL');

  const loadDues = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAndComputeAllMemberDues(members);
      setSnapshot(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load member dues ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members.length]);

  // Scoped items filtered by year (always includes All: Event & Subscription)
  const scopedItems = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.allDueItems.filter((item) => {
      if (selectedYear !== 'ALL' && item.year !== selectedYear) return false;
      return true;
    });
  }, [snapshot, selectedYear]);

  // Member-wise Total Due rows
  const memberRows = useMemo(() => {
    if (!snapshot) return [];

    const itemsByMember = new Map<number, MemberDueItem[]>();
    scopedItems.forEach((it) => {
      const list = itemsByMember.get(it.memberLedgerId);
      if (list) list.push(it);
      else itemsByMember.set(it.memberLedgerId, [it]);
    });

    const term = searchTerm.trim().toLowerCase();

    return snapshot.memberSummaries
      .map((summary) => {
        const filteredItems = itemsByMember.get(summary.memberLedgerId) || [];
        let totalDue = 0;
        let dueCount = 0;

        filteredItems.forEach((it) => {
          if (it.dueAmount > 0) {
            totalDue += it.dueAmount;
            dueCount += 1;
          }
        });

        return {
          ...summary,
          scopedTotalDue: totalDue,
          scopedDueCount: dueCount,
          scopedItems: filteredItems,
        };
      })
      .filter((row) => {
        if (selectedYear !== 'ALL' && row.scopedItems.length === 0) return false;
        if (statusFilter === 'DUE' && row.scopedTotalDue <= 0) return false;
        if (statusFilter === 'CLEARED' && row.scopedTotalDue > 0) return false;

        if (!term) return true;
        return (
          row.memberName.toLowerCase().includes(term) ||
          row.memberCode.toLowerCase().includes(term) ||
          (row.formNo || '').toLowerCase().includes(term) ||
          (row.phone || '').toLowerCase().includes(term) ||
          (row.committeeRole || '').toLowerCase().includes(term)
        );
      })
      .sort((a, b) => b.scopedTotalDue - a.scopedTotalDue || a.memberName.localeCompare(b.memberName));
  }, [snapshot, scopedItems, searchTerm, statusFilter, selectedYear]);

  // Distinct Event / Subscription statement rows
  const eventStatementRows = useMemo<EventStatementRow[]>(() => {
    if (!snapshot) return [];

    const itemsByEvent = new Map<number, MemberDueItem[]>();
    scopedItems.forEach((it) => {
      const list = itemsByEvent.get(it.eventId);
      if (list) list.push(it);
      else itemsByEvent.set(it.eventId, [it]);
    });

    const term = searchTerm.trim().toLowerCase();

    return snapshot.eventsCatalog
      .filter((ev) => (selectedYear === 'ALL' ? true : ev.year === selectedYear))
      .map((ev) => {
        const items = itemsByEvent.get(ev.id) || [];
        let totalDue = 0;
        let dueMembersCount = 0;

        items.forEach((it) => {
          if (it.dueAmount > 0) {
            totalDue += it.dueAmount;
            dueMembersCount += 1;
          }
        });

        return {
          ...ev,
          totalDue,
          dueMembersCount,
          applicableMembersCount: items.length,
          items: [...items].sort(
            (a, b) => b.dueAmount - a.dueAmount || a.memberName.localeCompare(b.memberName)
          ),
        };
      })
      .filter((evRow) => {
        if (statusFilter === 'DUE' && evRow.totalDue <= 0) return false;
        if (statusFilter === 'CLEARED' && evRow.totalDue > 0) return false;

        if (!term) return true;
        return (
          evRow.title.toLowerCase().includes(term) ||
          evRow.category.toLowerCase().includes(term) ||
          String(evRow.year).includes(term)
        );
      });
  }, [snapshot, scopedItems, selectedYear, statusFilter, searchTerm]);

  // Overall Total Due summary
  const totalDueSummary = useMemo(() => {
    let totalDue = 0;
    const dueMembersSet = new Set<number>();

    scopedItems.forEach((it) => {
      if (it.dueAmount > 0) {
        totalDue += it.dueAmount;
        dueMembersSet.add(it.memberLedgerId);
      }
    });

    return {
      totalDue,
      membersWithDueCount: dueMembersSet.size,
      totalMembersCount: snapshot?.memberSummaries.length || 0,
      eventsCount: eventStatementRows.length,
    };
  }, [scopedItems, snapshot, eventStatementRows.length]);

  const handleOpenEventView = (evRow: EventStatementRow) => {
    setEventModalSearch('');
    setEventModalStatus('ALL');
    setSelectedEventRow(evRow);
  };

  // Filtered member list inside the respective Event / Subscription View modal
  const eventModalMembers = useMemo(() => {
    if (!selectedEventRow) return [];
    const term = eventModalSearch.trim().toLowerCase();
    return selectedEventRow.items.filter((it) => {
      if (eventModalStatus === 'DUE' && it.dueAmount <= 0) return false;
      if (eventModalStatus === 'CLEARED' && it.dueAmount > 0) return false;
      if (!term) return true;
      return (
        it.memberName.toLowerCase().includes(term) ||
        it.memberCode.toLowerCase().includes(term) ||
        (it.formNo || '').toLowerCase().includes(term) ||
        (it.phone || '').toLowerCase().includes(term)
      );
    });
  }, [selectedEventRow, eventModalSearch, eventModalStatus]);

  const escapeCsv = (val: string | number | null | undefined) => {
    const s = val === undefined || val === null ? '' : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    if (!snapshot) return;

    const lines: string[] = [];
    if (activeView === 'members') {
      lines.push(
        ['Member ID', 'Form No', 'Member Name', 'Phone', 'Committee Role', 'Total Due (INR)', 'Pending Items'].join(',')
      );
      memberRows.forEach((r) => {
        lines.push(
          [
            escapeCsv(r.memberCode),
            escapeCsv(r.formNo || ''),
            escapeCsv(r.memberName),
            escapeCsv(r.phone || ''),
            escapeCsv(r.committeeRole || ''),
            r.scopedTotalDue,
            r.scopedDueCount,
          ].join(',')
        );
      });
    } else {
      lines.push(
        ['Type', 'Event / Subscription', 'Date', 'Fee (INR)', 'Members With Due', 'Total Due (INR)'].join(',')
      );
      eventStatementRows.forEach((ev) => {
        lines.push(
          [
            escapeCsv(ev.category),
            escapeCsv(ev.title),
            escapeCsv(dayjs(ev.date).format('DD-MM-YYYY')),
            ev.contributionAmount,
            ev.dueMembersCount,
            ev.totalDue,
          ].join(',')
        );
      });
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `KPNS-Dues-${activeView}-${dayjs().format('YYYY-MM-DD')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success('Dues report CSV downloaded.');
  };

  const handleExportEventModalCsv = () => {
    if (!selectedEventRow) return;
    const lines: string[] = [
      ['Member ID', 'Form No', 'Member Name', 'Phone', 'Event / Subscription', 'Required (INR)', 'Paid (INR)', 'Total Due (INR)', 'Status'].join(','),
    ];
    eventModalMembers.forEach((it) => {
      lines.push(
        [
          escapeCsv(it.memberCode),
          escapeCsv(it.formNo || ''),
          escapeCsv(it.memberName),
          escapeCsv(it.phone || ''),
          escapeCsv(it.title),
          it.required,
          it.paid,
          it.dueAmount,
          escapeCsv(it.status),
        ].join(',')
      );
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `KPNS-${selectedEventRow.title.replace(/[^a-z0-9]+/gi, '-')}-Dues.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success('Event member dues CSV downloaded.');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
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
          <h1 className="text-2xl font-black text-gray-900">
            All Member Dues
          </h1>
          <p className="text-xs text-gray-500">
            All (Event &amp; Subscription) — Total Due overview across KPNS members.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            icon={<ReloadOutlined />}
            onClick={loadDues}
            loading={loading}
            className="rounded-xl font-semibold text-xs h-10 sm:h-9 w-full sm:w-auto justify-center"
          >
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleExportCsv}
            disabled={loading || !snapshot}
            className="bg-[#3447AA] hover:bg-[#283887] rounded-xl font-bold text-xs h-10 sm:h-9 shadow-xs w-full sm:w-auto justify-center"
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Authorized Access Banner */}
      <div className="bg-[#FBEAEB]/70 border border-pink-200/80 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-gray-700">
          <TeamOutlined className="text-[#3447AA] text-base mt-0.5 sm:mt-0 shrink-0" />
          <span>
            <strong>Authorized Leadership View:</strong> Accessible to Admin,{' '}
            <strong>President &amp; General Secretary</strong>,{' '}
            <strong>Secretaries &amp; Portfolio In-Charge</strong>, and{' '}
            <strong>Executive Committee Members</strong>.
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#3447AA] shrink-0">
          KPNS Ledger Sync
        </span>
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
          <Spin size="large" />
          <p className="mt-4 text-xs font-semibold text-gray-500">
            Loading all member dues, events &amp; subscription records...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && errorMsg && (
        <Alert
          type="error"
          showIcon
          title="Could Not Load Member Dues"
          description={errorMsg}
          className="rounded-2xl"
        />
      )}

      {/* Main Content */}
      {!loading && !errorMsg && snapshot && (
        <>
          {/* Single Focused Total Due Card */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 text-[#3447AA] text-[10px] font-extrabold uppercase tracking-wider">
                All (Event &amp; Subscription)
              </span>
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-400 pt-1">
                TOTAL DUE
              </p>
              <p className="text-2xl sm:text-4xl font-black text-red-600 leading-tight">
                ₹{totalDueSummary.totalDue.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
                Pending across <strong>{totalDueSummary.membersWithDueCount}</strong> of{' '}
                <strong>{totalDueSummary.totalMembersCount}</strong> members
                {selectedYear !== 'ALL' ? ` in ${selectedYear}` : ''}
              </p>
            </div>

            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center text-xl sm:text-2xl shrink-0">
              <ExclamationCircleOutlined />
            </div>
          </div>

          {/* Filters & Data Container */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-sm space-y-4">
            {/* Filter Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl bg-blue-50 text-[#3447AA] text-xs font-bold border border-blue-100 w-full sm:w-auto self-start">
                <WalletOutlined />
                <span>All (Event &amp; Subscription)</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
                <Input
                  placeholder={
                    activeView === 'members'
                      ? 'Search member, ID, phone...'
                      : 'Search Event / Subscription name...'
                  }
                  prefix={<SearchOutlined className="text-gray-400" />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  allowClear
                  className="w-full sm:w-60 rounded-xl text-xs h-10 sm:h-9"
                />

                <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                  <Select
                    value={statusFilter}
                    onChange={setStatusFilter}
                    className="w-full sm:w-36 text-xs h-10 sm:h-9"
                    options={[
                      { label: 'All', value: 'ALL' },
                      { label: 'Due Pending', value: 'DUE' },
                      { label: 'Cleared', value: 'CLEARED' },
                    ]}
                  />

                  <Select
                    value={selectedYear}
                    onChange={setSelectedYear}
                    className="w-full sm:w-28 text-xs h-10 sm:h-9"
                    options={[
                      { label: 'All Years', value: 'ALL' },
                      ...snapshot.years.map((y) => ({ label: String(y), value: y })),
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* View Switch Tabs */}
            <Tabs
              activeKey={activeView}
              onChange={(key) => setActiveView(key as 'members' | 'events')}
              className="dues-responsive-tabs"
              items={[
                {
                  key: 'members',
                  label: (
                    <span className="font-bold flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                      <UserOutlined />
                      <span className="sm:hidden">Members ({memberRows.length})</span>
                      <span className="hidden sm:inline">
                        Member-wise Total Due ({memberRows.length})
                      </span>
                    </span>
                  ),
                },
                {
                  key: 'events',
                  label: (
                    <span className="font-bold flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                      <WalletOutlined />
                      <span className="sm:hidden">
                        Events &amp; Subs ({eventStatementRows.length})
                      </span>
                      <span className="hidden sm:inline">
                        Event / Subscription Statement ({eventStatementRows.length})
                      </span>
                    </span>
                  ),
                },
              ]}
            />

            {/* TAB 1: MEMBER-WISE TOTAL DUE */}
            {activeView === 'members' && (
              <>
                {memberRows.length === 0 ? (
                  <div className="py-10 text-center">
                    <Empty description="No member dues records match your selected filters" />
                  </div>
                ) : (
                  <>
                    {/* Mobile Cards */}
                    <div className="block lg:hidden space-y-3">
                      {memberRows.map((row) => (
                        <div
                          key={row.memberLedgerId}
                          className="bg-gray-50 rounded-2xl p-4 border border-gray-200/80 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 flex-1">
                              <h3 className="font-black text-gray-900 text-sm leading-snug break-words">
                                {row.memberName}
                              </h3>
                              <p className="font-mono text-xs font-bold text-[#3447AA] mt-0.5 break-all">
                                {row.memberCode}
                                {row.formNo ? ` • #${row.formNo}` : ''}
                              </p>
                              {row.phone && (
                                <p className="text-[11px] text-gray-500 mt-0.5">{row.phone}</p>
                              )}
                              {row.committeeRole && (
                                <Tag color="gold" className="mt-1.5 text-[10px] font-bold m-0">
                                  {row.committeeRole}
                                </Tag>
                              )}
                            </div>
                            <div className="shrink-0 text-right">
                              {row.scopedTotalDue > 0 ? (
                                <>
                                  <span className="inline-block px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-600 font-black text-xs whitespace-nowrap">
                                    ₹{row.scopedTotalDue.toLocaleString('en-IN')}
                                  </span>
                                  <p className="text-[10px] text-gray-400 font-medium mt-1">
                                    Total Due
                                  </p>
                                </>
                              ) : (
                                <Tag color="success" className="font-bold text-xs m-0 whitespace-nowrap">
                                  ✓ Cleared
                                </Tag>
                              )}
                            </div>
                          </div>

                          <Button
                            block
                            icon={<EyeOutlined />}
                            onClick={() => setSelectedMember(row)}
                            className="rounded-xl font-bold text-xs h-10"
                          >
                            View ({row.scopedDueCount} pending)
                          </Button>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <Table
                        dataSource={memberRows}
                        rowKey="memberLedgerId"
                        pagination={{ pageSize: 10, showSizeChanger: true }}
                        columns={[
                          {
                            title: 'Member',
                            key: 'member',
                            render: (_, row) => (
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-xs text-gray-900">
                                    {row.memberName}
                                  </span>
                                  {row.committeeRole && (
                                    <Tag color="gold" className="text-[10px] font-bold m-0">
                                      {row.committeeRole}
                                    </Tag>
                                  )}
                                </div>
                                <div className="text-[11px] text-gray-500 mt-0.5">
                                  <span className="font-mono font-bold text-[#3447AA]">
                                    {row.memberCode}
                                  </span>
                                  {row.formNo ? ` • Form #${row.formNo}` : ''}
                                  {row.phone ? ` • ${row.phone}` : ''}
                                </div>
                              </div>
                            ),
                          },
                          {
                            title: 'Total Due',
                            dataIndex: 'scopedTotalDue',
                            key: 'totalDue',
                            align: 'right',
                            sorter: (a, b) => a.scopedTotalDue - b.scopedTotalDue,
                            render: (val: number, row) => (
                              <div className="text-right">
                                <span
                                  className={`text-xs font-black ${
                                    val > 0 ? 'text-red-600' : 'text-green-600'
                                  }`}
                                >
                                  ₹{val.toLocaleString('en-IN')}
                                </span>
                                {row.scopedDueCount > 0 && (
                                  <p className="text-[10px] text-gray-400">
                                    {row.scopedDueCount} pending
                                  </p>
                                )}
                              </div>
                            ),
                          },
                          {
                            title: 'Status',
                            key: 'status',
                            align: 'center',
                            render: (_, row) =>
                              row.scopedTotalDue > 0 ? (
                                <Tag color="error" className="font-bold text-[10px] rounded-md">
                                  Due Pending
                                </Tag>
                              ) : (
                                <Tag color="success" className="font-bold text-[10px] rounded-md">
                                  ✓ Cleared
                                </Tag>
                              ),
                          },
                          {
                            title: 'Action',
                            key: 'action',
                            align: 'right',
                            render: (_, row) => (
                              <Button
                                size="small"
                                icon={<EyeOutlined />}
                                onClick={() => setSelectedMember(row)}
                                className="rounded-lg text-xs font-semibold"
                              >
                                View
                              </Button>
                            ),
                          },
                        ]}
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {/* TAB 2: ALL EVENT / SUBSCRIPTION NAMES WITH VIEW BUTTON */}
            {activeView === 'events' && (
              <>
                {eventStatementRows.length === 0 ? (
                  <div className="py-10 text-center">
                    <Empty description="No Events or Subscriptions match your selected filters" />
                  </div>
                ) : (
                  <>
                    {/* Mobile Cards */}
                    <div className="block lg:hidden space-y-3">
                      {eventStatementRows.map((ev) => (
                        <div
                          key={ev.id}
                          className="bg-gray-50 rounded-2xl p-4 border border-gray-200/80 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 flex-1">
                              <Tag
                                color={ev.category === 'SUBSCRIPTION' ? 'blue' : 'purple'}
                                className="font-bold text-[10px] uppercase rounded-md mb-1 m-0"
                              >
                                {ev.category === 'SUBSCRIPTION' ? 'Subscription' : 'Event'}
                              </Tag>
                              <h3 className="font-black text-gray-900 text-sm leading-snug break-words mt-1">
                                {ev.title}
                              </h3>
                              <p className="text-[11px] text-gray-500 mt-1">
                                {dayjs(ev.date).format('DD MMM YYYY')} &bull;{' '}
                                {ev.contributionAmount > 0
                                  ? `Fee: ₹${ev.contributionAmount.toLocaleString('en-IN')}`
                                  : 'Voluntary'}
                              </p>
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                Members with due: <strong>{ev.dueMembersCount}</strong> /{' '}
                                {ev.applicableMembersCount}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              {ev.totalDue > 0 ? (
                                <>
                                  <span className="inline-block px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-600 font-black text-xs whitespace-nowrap">
                                    ₹{ev.totalDue.toLocaleString('en-IN')}
                                  </span>
                                  <p className="text-[10px] text-gray-400 font-medium mt-1">
                                    Total Due
                                  </p>
                                </>
                              ) : (
                                <Tag color="success" className="font-bold text-xs m-0 whitespace-nowrap">
                                  ✓ Cleared
                                </Tag>
                              )}
                            </div>
                          </div>

                          <Button
                            block
                            type="primary"
                            icon={<EyeOutlined />}
                            onClick={() => handleOpenEventView(ev)}
                            className="bg-[#3447AA] rounded-xl font-bold text-xs h-10"
                          >
                            View Full List ({ev.applicableMembersCount} members)
                          </Button>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <Table
                        dataSource={eventStatementRows}
                        rowKey="id"
                        pagination={{ pageSize: 12, showSizeChanger: true }}
                        columns={[
                          {
                            title: 'Event / Subscription',
                            key: 'title',
                            render: (_, ev) => (
                              <div>
                                <p className="text-xs font-bold text-gray-900">{ev.title}</p>
                                <span className="text-[10px] text-gray-400">
                                  {dayjs(ev.date).format('DD MMM YYYY')}
                                </span>
                              </div>
                            ),
                          },
                          {
                            title: 'Type',
                            dataIndex: 'category',
                            key: 'category',
                            render: (cat: DuesCategory) => (
                              <Tag
                                color={cat === 'SUBSCRIPTION' ? 'blue' : 'purple'}
                                className="font-bold text-[10px] uppercase rounded-md"
                              >
                                {cat === 'SUBSCRIPTION' ? 'Subscription' : 'Event'}
                              </Tag>
                            ),
                          },
                          {
                            title: 'Amount / Member',
                            dataIndex: 'contributionAmount',
                            key: 'contributionAmount',
                            align: 'right',
                            render: (val: number) => (
                              <span className="text-xs font-semibold text-gray-700">
                                {val > 0 ? `₹${val.toLocaleString('en-IN')}` : 'Voluntary'}
                              </span>
                            ),
                          },
                          {
                            title: 'Members With Due',
                            dataIndex: 'dueMembersCount',
                            key: 'dueMembersCount',
                            align: 'center',
                            render: (count: number, ev) => (
                              <span className="text-xs font-semibold text-gray-600">
                                {count} / {ev.applicableMembersCount}
                              </span>
                            ),
                          },
                          {
                            title: 'Total Due',
                            dataIndex: 'totalDue',
                            key: 'totalDue',
                            align: 'right',
                            sorter: (a, b) => a.totalDue - b.totalDue,
                            render: (val: number) => (
                              <span
                                className={`text-xs font-black ${
                                  val > 0 ? 'text-red-600' : 'text-green-600'
                                }`}
                              >
                                ₹{val.toLocaleString('en-IN')}
                              </span>
                            ),
                          },
                          {
                            title: 'Action',
                            key: 'action',
                            align: 'right',
                            render: (_, ev) => (
                              <Button
                                size="small"
                                type="primary"
                                icon={<EyeOutlined />}
                                onClick={() => handleOpenEventView(ev)}
                                className="bg-[#3447AA] rounded-lg text-xs font-bold"
                              >
                                View
                              </Button>
                            ),
                          },
                        ]}
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Member Breakdown Modal */}
      <Modal
        open={!!selectedMember}
        onCancel={() => setSelectedMember(null)}
        centered
        footer={[
          <Button
            key="close"
            onClick={() => setSelectedMember(null)}
            className="rounded-xl font-semibold h-9"
          >
            Close
          </Button>,
        ]}
        width={760}
        style={{ maxWidth: 'calc(100vw - 24px)' }}
        destroyOnHidden
        title={
          selectedMember && (
            <div className="space-y-0.5 pr-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-base font-black text-gray-900">
                  {selectedMember.memberName}
                </span>
                <span className="font-mono text-[11px] sm:text-xs font-bold text-[#3447AA] bg-blue-50 px-2 py-0.5 rounded-md">
                  {selectedMember.memberCode}
                </span>
                {selectedMember.committeeRole && (
                  <Tag color="gold" className="font-bold text-[10px] m-0">
                    {selectedMember.committeeRole}
                  </Tag>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-gray-500 font-normal">
                {selectedMember.formNo ? `Form #${selectedMember.formNo} • ` : ''}
                {selectedMember.phone ? `Mobile: ${selectedMember.phone}` : 'All (Event & Subscription) Statement'}
              </p>
            </div>
          )
        }
      >
        {selectedMember && (
          <div className="space-y-4 pt-2">
            <div className="bg-red-50 border border-red-100 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-red-500">Total Due</p>
                <p className="text-xl sm:text-2xl font-black text-red-600 mt-0.5">
                  ₹{selectedMember.totalDue.toLocaleString('en-IN')}
                </p>
              </div>
              <Tag color={selectedMember.totalDue > 0 ? 'error' : 'success'} className="font-bold m-0 shrink-0">
                {selectedMember.totalDue > 0
                  ? `${selectedMember.dueItemsCount} Pending`
                  : '✓ All Cleared'}
              </Tag>
            </div>

            {/* Mobile Card List */}
            <div className="block sm:hidden space-y-2.5 max-h-[52vh] overflow-y-auto pr-0.5">
              {selectedMember.items.map((it) => (
                <div
                  key={it.key}
                  className="bg-gray-50 rounded-xl p-3 border border-gray-200/80 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Tag
                        color={it.category === 'SUBSCRIPTION' ? 'blue' : 'purple'}
                        className="font-bold text-[9px] uppercase rounded m-0 mb-1"
                      >
                        {it.category === 'SUBSCRIPTION' ? 'Subscription' : 'Event'}
                      </Tag>
                      <p className="font-bold text-gray-900 leading-snug break-words">{it.title}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {dayjs(it.date).format('DD MMM YYYY')}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {it.status === 'DUE' ? (
                        <Tag color="error" className="font-bold text-[10px] m-0 whitespace-nowrap">
                          Due: ₹{it.dueAmount.toLocaleString('en-IN')}
                        </Tag>
                      ) : it.status === 'DONATION' ? (
                        <Tag color="gold" className="font-bold text-[10px] m-0 whitespace-nowrap">
                          +₹{it.donationAmt.toLocaleString('en-IN')}
                        </Tag>
                      ) : (
                        <Tag color="success" className="font-bold text-[10px] m-0 whitespace-nowrap">
                          ✓ Cleared
                        </Tag>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-gray-200/70">
                    <span className="text-gray-500">
                      Required: <strong className="text-gray-800">₹{it.required.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="text-gray-500">
                      Paid: <strong className="text-green-700">₹{it.paid.toLocaleString('en-IN')}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <Table
                dataSource={selectedMember.items}
                rowKey="key"
                size="small"
                pagination={{ pageSize: 8, showSizeChanger: false }}
                columns={[
                  {
                    title: 'Event / Subscription',
                    key: 'title',
                    render: (_, it) => (
                      <div>
                        <p className="text-xs font-bold text-gray-800">{it.title}</p>
                        <span className="text-[10px] text-gray-400">
                          {dayjs(it.date).format('DD MMM YYYY')}
                        </span>
                      </div>
                    ),
                  },
                  {
                    title: 'Type',
                    dataIndex: 'category',
                    key: 'category',
                    render: (cat: DuesCategory) => (
                      <Tag
                        color={cat === 'SUBSCRIPTION' ? 'blue' : 'purple'}
                        className="font-bold text-[10px] uppercase rounded-md"
                      >
                        {cat === 'SUBSCRIPTION' ? 'Subscription' : 'Event'}
                      </Tag>
                    ),
                  },
                  {
                    title: 'Required',
                    dataIndex: 'required',
                    key: 'required',
                    align: 'right',
                    render: (val: number) => `₹${val.toLocaleString('en-IN')}`,
                  },
                  {
                    title: 'Paid',
                    dataIndex: 'paid',
                    key: 'paid',
                    align: 'right',
                    render: (val: number) => (
                      <span className="font-bold text-green-700">
                        ₹{val.toLocaleString('en-IN')}
                      </span>
                    ),
                  },
                  {
                    title: 'Status',
                    key: 'status',
                    align: 'right',
                    render: (_, it) =>
                      it.status === 'DUE' ? (
                        <Tag color="error" className="font-bold text-[10px]">
                          Due: ₹{it.dueAmount.toLocaleString('en-IN')}
                        </Tag>
                      ) : it.status === 'DONATION' ? (
                        <Tag color="gold" className="font-bold text-[10px]">
                          ✓ Paid + ₹{it.donationAmt.toLocaleString('en-IN')}
                        </Tag>
                      ) : (
                        <Tag color="success" className="font-bold text-[10px]">
                          ✓ Cleared
                        </Tag>
                      ),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Respective Event / Subscription Full Member List Modal */}
      <Modal
        open={!!selectedEventRow}
        onCancel={() => setSelectedEventRow(null)}
        centered
        footer={[
          <Button
            key="export"
            icon={<DownloadOutlined />}
            onClick={handleExportEventModalCsv}
            className="rounded-xl font-semibold h-9"
          >
            Export CSV
          </Button>,
          <Button
            key="close"
            type="primary"
            onClick={() => setSelectedEventRow(null)}
            className="bg-[#3447AA] rounded-xl font-bold h-9"
          >
            Close
          </Button>,
        ]}
        width={820}
        style={{ maxWidth: 'calc(100vw - 24px)' }}
        destroyOnHidden
        title={
          selectedEventRow && (
            <div className="space-y-1 pr-6">
              <div className="flex flex-wrap items-center gap-2">
                <Tag
                  color={selectedEventRow.category === 'SUBSCRIPTION' ? 'blue' : 'purple'}
                  className="font-bold text-[10px] uppercase m-0"
                >
                  {selectedEventRow.category === 'SUBSCRIPTION' ? 'Subscription' : 'Event'}
                </Tag>
                <span className="text-sm sm:text-base font-black text-gray-900 leading-snug">
                  {selectedEventRow.title}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-gray-500 font-normal">
                Date: {dayjs(selectedEventRow.date).format('DD MMM YYYY')} &bull; Fee per Member: ₹
                {selectedEventRow.contributionAmount.toLocaleString('en-IN')}
              </p>
            </div>
          )
        }
      >
        {selectedEventRow && (
          <div className="space-y-4 pt-2">
            {/* Summary Strip */}
            <div className="bg-red-50 border border-red-100 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div>
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-red-500">
                  Total Due for {selectedEventRow.title}
                </p>
                <p className="text-xl sm:text-2xl font-black text-red-600 mt-0.5">
                  ₹{selectedEventRow.totalDue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-left sm:text-right text-xs text-gray-600">
                <p>
                  <strong>{selectedEventRow.dueMembersCount}</strong> members with due
                </p>
                <p className="text-[11px] text-gray-500">
                  Total applicable members: {selectedEventRow.applicableMembersCount}
                </p>
              </div>
            </div>

            {/* Modal Search & Status Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <Input
                placeholder="Search member name, ID, phone..."
                prefix={<SearchOutlined className="text-gray-400" />}
                value={eventModalSearch}
                onChange={(e) => setEventModalSearch(e.target.value)}
                allowClear
                className="w-full sm:w-64 rounded-xl text-xs h-10 sm:h-9"
              />
              <Select
                value={eventModalStatus}
                onChange={setEventModalStatus}
                className="w-full sm:w-44 text-xs h-10 sm:h-9"
                options={[
                  { label: `All Members (${selectedEventRow.applicableMembersCount})`, value: 'ALL' },
                  { label: `Due Pending (${selectedEventRow.dueMembersCount})`, value: 'DUE' },
                  {
                    label: `Cleared (${
                      selectedEventRow.applicableMembersCount - selectedEventRow.dueMembersCount
                    })`,
                    value: 'CLEARED',
                  },
                ]}
              />
            </div>

            {/* Mobile Card List */}
            <div className="block sm:hidden space-y-2.5 max-h-[48vh] overflow-y-auto pr-0.5">
              {eventModalMembers.length === 0 ? (
                <div className="py-6 text-center">
                  <Empty description="No matching members" />
                </div>
              ) : (
                eventModalMembers.map((it) => (
                  <div
                    key={it.key}
                    className="bg-gray-50 rounded-xl p-3 border border-gray-200/80 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-gray-900 leading-snug break-words">
                          {it.memberName}
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5 break-all">
                          <span className="font-mono font-bold text-[#3447AA]">
                            {it.memberCode}
                          </span>
                          {it.formNo ? ` • #${it.formNo}` : ''}
                          {it.phone ? ` • ${it.phone}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {it.dueAmount > 0 ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-red-50 border border-red-200 text-red-600 font-black text-[11px] whitespace-nowrap">
                            Due: ₹{it.dueAmount.toLocaleString('en-IN')}
                          </span>
                        ) : it.status === 'DONATION' ? (
                          <Tag color="gold" className="font-bold text-[10px] m-0 whitespace-nowrap">
                            +₹{it.donationAmt.toLocaleString('en-IN')}
                          </Tag>
                        ) : (
                          <Tag color="success" className="font-bold text-[10px] m-0 whitespace-nowrap">
                            ✓ Cleared
                          </Tag>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-gray-200/70">
                      <span className="text-gray-500">
                        Required: <strong className="text-gray-800">₹{it.required.toLocaleString('en-IN')}</strong>
                      </span>
                      <span className="text-gray-500">
                        Paid: <strong className="text-green-700">₹{it.paid.toLocaleString('en-IN')}</strong>
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <Table
                dataSource={eventModalMembers}
                rowKey="key"
                size="small"
                pagination={{ pageSize: 10, showSizeChanger: true }}
                columns={[
                  {
                    title: 'Member',
                    key: 'member',
                    render: (_, it) => (
                      <div>
                        <p className="text-xs font-bold text-gray-900">{it.memberName}</p>
                        <p className="text-[11px] text-gray-500">
                          <span className="font-mono font-bold text-[#3447AA]">
                            {it.memberCode}
                          </span>
                          {it.formNo ? ` • Form #${it.formNo}` : ''}
                          {it.phone ? ` • ${it.phone}` : ''}
                        </p>
                      </div>
                    ),
                  },
                  {
                    title: 'Required',
                    dataIndex: 'required',
                    key: 'required',
                    align: 'right',
                    render: (val: number) => `₹${val.toLocaleString('en-IN')}`,
                  },
                  {
                    title: 'Paid',
                    dataIndex: 'paid',
                    key: 'paid',
                    align: 'right',
                    render: (val: number) => (
                      <span className="font-bold text-green-700">
                        ₹{val.toLocaleString('en-IN')}
                      </span>
                    ),
                  },
                  {
                    title: 'Total Due',
                    dataIndex: 'dueAmount',
                    key: 'dueAmount',
                    align: 'right',
                    sorter: (a, b) => a.dueAmount - b.dueAmount,
                    render: (val: number) => (
                      <span
                        className={`font-black text-xs ${
                          val > 0 ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        ₹{val.toLocaleString('en-IN')}
                      </span>
                    ),
                  },
                  {
                    title: 'Status',
                    key: 'status',
                    align: 'center',
                    render: (_, it) =>
                      it.status === 'DUE' ? (
                        <Tag color="error" className="font-bold text-[10px]">
                          Due Pending
                        </Tag>
                      ) : it.status === 'DONATION' ? (
                        <Tag color="gold" className="font-bold text-[10px]">
                          ✓ Paid + ₹{it.donationAmt.toLocaleString('en-IN')} Donation
                        </Tag>
                      ) : (
                        <Tag color="success" className="font-bold text-[10px]">
                          ✓ Cleared
                        </Tag>
                      ),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminMemberDuesPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const { currentUser, currentRole, members, isLoading } = usePortal();

  const isAdmin = currentRole === 'ADMIN' || currentRole === 'SUPERADMIN';
  const canViewDues = hasMemberDuesAccess(currentUser, currentRole, members);

  useEffect(() => {
    if (!isLoading) {
      if (!currentUser) {
        router.replace(`/login?redirect=${encodeURIComponent('/admin/dues')}`);
      } else if (!canViewDues) {
        message.warning(
          'Access restricted: Only Admin and Managing Committee members can view all member dues.'
        );
        router.replace('/member/dashboard');
      }
    }
  }, [currentUser, isLoading, canViewDues, router, message]);

  if (isLoading || !currentUser || !canViewDues) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center">
        <Spin size="large" />
        <p className="mt-4 text-xs font-semibold text-gray-500">
          Verifying Managing Committee access...
        </p>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <AdminLayout>
        <MemberDuesContent />
      </AdminLayout>
    );
  }

  return (
    <MemberLayout>
      <MemberDuesContent />
    </MemberLayout>
  );
}
