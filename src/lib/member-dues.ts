import dayjs from 'dayjs';
import { transactionsSupabase } from '@/lib/supabase/transactions-client';
import { Member } from '@/types';

export type DuesCategory = 'EVENT' | 'SUBSCRIPTION';
export type DuesItemStatus = 'PAID' | 'DUE' | 'DONATION';

export interface LedgerMemberRecord {
  id: number;
  form_no: string | null;
  member_code: string;
  name: string;
  father_name: string | null;
  date_of_admission: string | null;
  phone: string | null;
  blood_group: string | null;
}

export interface LedgerEventRecord {
  id: number;
  title: string;
  description: string | null;
  contribution_amount: number;
  event_date: string;
}

export interface LedgerEventDueRecord {
  id: number;
  event_id: number;
  member_id: number;
  amount: number;
  paid_amount: number | null;
  status: string | null;
}

export interface LedgerTransactionRecord {
  id: number;
  receipt_no: string;
  member_id: number;
  event_id: number | null;
  due_id: number | null;
  type: string;
  amount: number;
  payment_mode: string;
  notes: string | null;
  created_at: string;
}

export interface MemberDueItem {
  key: string;
  memberLedgerId: number;
  memberCode: string;
  memberName: string;
  formNo: string | null;
  phone: string | null;
  committeeRole?: string;
  eventId: number;
  title: string;
  date: string;
  year: number;
  category: DuesCategory;
  required: number;
  paid: number;
  feePaid: number;
  donationAmt: number;
  dueAmount: number;
  balance: number;
  status: DuesItemStatus;
}

export interface MemberDuesSummary {
  memberLedgerId: number;
  memberCode: string;
  memberName: string;
  fatherName: string | null;
  formNo: string | null;
  phone: string | null;
  admissionDate: string | null;
  committeeRole?: string;
  portalStatus?: string;
  eventDue: number;
  subscriptionDue: number;
  totalDue: number;
  totalPaid: number;
  totalDonation: number;
  dueItemsCount: number;
  eventDueItemsCount: number;
  subscriptionDueItemsCount: number;
  items: MemberDueItem[];
}

export interface EventCatalogEntry {
  id: number;
  title: string;
  date: string;
  year: number;
  category: DuesCategory;
  contributionAmount: number;
}

export interface AllMemberDuesSnapshot {
  memberSummaries: MemberDuesSummary[];
  allDueItems: MemberDueItem[];
  eventsCatalog: EventCatalogEntry[];
  years: number[];
}

export function classifyLedgerCategory(title: string): DuesCategory {
  const lower = (title || '').toLowerCase();
  if (lower.includes('subscription') || lower.includes('registration fee')) {
    return 'SUBSCRIPTION';
  }
  return 'EVENT';
}

async function fetchAllRows<T>(table: string, orderBy?: { column: string; ascending: boolean }): Promise<T[]> {
  const pageSize = 1000;
  let from = 0;
  const results: T[] = [];

  while (true) {
    let query = transactionsSupabase.from(table).select('*').range(from, from + pageSize - 1);
    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending });
    }
    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed loading ${table}: ${error.message}`);
    }
    const chunk = (data || []) as T[];
    results.push(...chunk);
    if (chunk.length < pageSize) break;
    from += pageSize;
  }

  return results;
}

export async function fetchAndComputeAllMemberDues(
  portalMembers: Member[] = []
): Promise<AllMemberDuesSnapshot> {
  const [ledgerMembers, events, eventDues, transactions] = await Promise.all([
    fetchAllRows<LedgerMemberRecord>('members', { column: 'name', ascending: true }),
    fetchAllRows<LedgerEventRecord>('events', { column: 'event_date', ascending: false }),
    fetchAllRows<LedgerEventDueRecord>('event_dues'),
    fetchAllRows<LedgerTransactionRecord>('transactions', { column: 'created_at', ascending: false }),
  ]);

  // Index portal members by memberId / phone / name for committee role enrichment
  const portalByCode = new Map<string, Member>();
  const portalByPhone = new Map<string, Member>();
  portalMembers.forEach((pm) => {
    if (pm.memberId) portalByCode.set(pm.memberId.trim().toLowerCase(), pm);
    if (pm.whatsapp) portalByPhone.set(pm.whatsapp.trim(), pm);
  });

  // Events that use explicit event_dues assignment
  const allDuesEventIds = new Set<number>(eventDues.map((d) => d.event_id));

  // Pre-group event_dues and transactions by member_id for O(1) lookup
  const duesByMember = new Map<number, LedgerEventDueRecord[]>();
  eventDues.forEach((d) => {
    const list = duesByMember.get(d.member_id);
    if (list) list.push(d);
    else duesByMember.set(d.member_id, [d]);
  });

  const txsByMember = new Map<number, LedgerTransactionRecord[]>();
  transactions.forEach((t) => {
    const list = txsByMember.get(t.member_id);
    if (list) list.push(t);
    else txsByMember.set(t.member_id, [t]);
  });

  const eventsCatalog: EventCatalogEntry[] = events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    date: ev.event_date,
    year: dayjs(ev.event_date).year(),
    category: classifyLedgerCategory(ev.title),
    contributionAmount: Number(ev.contribution_amount) || 0,
  }));

  const yearsSet = new Set<number>();
  eventsCatalog.forEach((e) => {
    if (!isNaN(e.year)) yearsSet.add(e.year);
  });

  const allDueItems: MemberDueItem[] = [];
  const memberSummaries: MemberDuesSummary[] = [];

  for (const lm of ledgerMembers) {
    const portalMatch =
      portalByCode.get((lm.member_code || '').trim().toLowerCase()) ||
      (lm.phone ? portalByPhone.get(lm.phone.trim()) : undefined);

    const admissionDate = lm.date_of_admission ? dayjs(lm.date_of_admission) : null;
    const admissionYear = admissionDate && admissionDate.isValid() ? admissionDate.year() : null;

    const memberDuesRows = duesByMember.get(lm.id) || [];
    const assignedEventMap = new Map<number, LedgerEventDueRecord>();
    memberDuesRows.forEach((d) => assignedEventMap.set(d.event_id, d));

    const memberTxs = txsByMember.get(lm.id) || [];
    const txsByEvent = new Map<number, LedgerTransactionRecord[]>();
    memberTxs.forEach((t) => {
      if (t.event_id !== null) {
        const list = txsByEvent.get(t.event_id);
        if (list) list.push(t);
        else txsByEvent.set(t.event_id, [t]);
      }
    });

    const totalPaid = memberTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const explicitDonations = memberTxs
      .filter((t) => t.type === 'member_donation' || t.type?.toLowerCase().includes('donation'))
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    let surplusDonationFromPayments = 0;
    let eventDue = 0;
    let subscriptionDue = 0;
    let eventDueItemsCount = 0;
    let subscriptionDueItemsCount = 0;
    const items: MemberDueItem[] = [];

    for (const ev of events) {
      const baseReq = Number(ev.contribution_amount) || 0;
      const assignedRow = assignedEventMap.get(ev.id);
      const evTxs = txsByEvent.get(ev.id) || [];
      const hasTx = evTxs.length > 0;
      const evYear = dayjs(ev.event_date).year();

      // Match applicability filtering from member/transactions/page.tsx
      const isRegFee = ev.title.toLowerCase().includes('registration fee');
      if (baseReq <= 0) {
        if (!hasTx) continue;
      } else if (!hasTx && !assignedRow) {
        // Registration fees are strictly assignment-based (do not auto-bill from admission year)
        if (isRegFee) continue;
        if (allDuesEventIds.has(ev.id)) continue;
        if (admissionYear !== null && evYear < admissionYear) continue;
      }

      const totalPaidForEvent = evTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      const feePaidAmt = evTxs
        .filter((t) => t.type === 'member_payment')
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      const donationAmtExplicit = evTxs
        .filter((t) => t.type === 'member_donation' || t.type?.toLowerCase().includes('donation'))
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

      let isApplicable = true;
      if (isRegFee && admissionYear !== null && admissionYear !== evYear && feePaidAmt === 0) {
        isApplicable = false;
      }
      if (admissionYear !== null && evYear < admissionYear && totalPaidForEvent === 0) {
        isApplicable = false;
      }
      if (!isApplicable) continue;

      const requiredAmt =
        assignedRow && assignedRow.amount !== null && assignedRow.amount !== undefined
          ? Number(assignedRow.amount)
          : baseReq;

      const effectiveBalance = totalPaidForEvent - requiredAmt;

      if (requiredAmt > 0 && feePaidAmt > requiredAmt) {
        surplusDonationFromPayments += feePaidAmt - requiredAmt;
      }

      const category = classifyLedgerCategory(ev.title);
      const dueAmount = effectiveBalance < 0 ? Math.abs(effectiveBalance) : 0;

      let status: DuesItemStatus = 'PAID';
      if (dueAmount > 0) {
        status = 'DUE';
        if (category === 'SUBSCRIPTION') {
          subscriptionDue += dueAmount;
          subscriptionDueItemsCount += 1;
        } else {
          eventDue += dueAmount;
          eventDueItemsCount += 1;
        }
      } else if (donationAmtExplicit > 0 || effectiveBalance > 0) {
        status = 'DONATION';
      }

      const rowDonation =
        donationAmtExplicit > 0
          ? donationAmtExplicit
          : effectiveBalance > 0
            ? effectiveBalance
            : 0;

      const item: MemberDueItem = {
        key: `${lm.id}-${ev.id}`,
        memberLedgerId: lm.id,
        memberCode: lm.member_code,
        memberName: lm.name,
        formNo: lm.form_no,
        phone: lm.phone || portalMatch?.whatsapp || null,
        committeeRole: portalMatch?.committeeRole,
        eventId: ev.id,
        title: ev.title,
        date: ev.event_date,
        year: evYear,
        category,
        required: requiredAmt,
        paid: totalPaidForEvent,
        feePaid: feePaidAmt,
        donationAmt: rowDonation,
        dueAmount,
        balance: effectiveBalance,
        status,
      };

      items.push(item);
      allDueItems.push(item);
    }

    memberSummaries.push({
      memberLedgerId: lm.id,
      memberCode: lm.member_code,
      memberName: lm.name,
      fatherName: lm.father_name,
      formNo: lm.form_no,
      phone: lm.phone || portalMatch?.whatsapp || null,
      admissionDate: lm.date_of_admission,
      committeeRole: portalMatch?.committeeRole,
      portalStatus: portalMatch?.status,
      eventDue,
      subscriptionDue,
      totalDue: eventDue + subscriptionDue,
      totalPaid,
      totalDonation: explicitDonations + surplusDonationFromPayments,
      dueItemsCount: eventDueItemsCount + subscriptionDueItemsCount,
      eventDueItemsCount,
      subscriptionDueItemsCount,
      items,
    });
  }

  return {
    memberSummaries,
    allDueItems,
    eventsCatalog,
    years: Array.from(yearsSet).sort((a, b) => b - a),
  };
}
