import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsServerClient } from '@/lib/supabase/transactions-server';

export const dynamic = 'force-dynamic';

async function fetchAllRows<T>(
  supabase: ReturnType<typeof getTransactionsServerClient>,
  table: string,
  orderBy?: { column: string; ascending: boolean }
): Promise<T[]> {
  const pageSize = 1000;
  let from = 0;
  const results: T[] = [];

  while (true) {
    let query = supabase.from(table).select('*').range(from, from + pageSize - 1);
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

export async function GET(request: NextRequest) {
  try {
    const supabase = getTransactionsServerClient();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'all';

    if (mode === 'member') {
      const memberCode = (searchParams.get('memberCode') || '').trim();
      const memberName = (searchParams.get('name') || '').trim();

      if (!memberCode && !memberName) {
        return NextResponse.json(
          { error: 'memberCode or name query parameter is required.' },
          { status: 400 }
        );
      }

      // 1. Find member in kpns1935 backend
      let matchedMember: any = null;
      if (memberCode) {
        const { data: memberMatches, error: memberErr } = await supabase
          .from('members')
          .select('*')
          .ilike('member_code', memberCode)
          .limit(1);

        if (memberErr) {
          throw new Error(`Could not connect to transactions ledger: ${memberErr.message}`);
        }
        matchedMember = memberMatches && memberMatches.length > 0 ? memberMatches[0] : null;
      }

      if (!matchedMember && memberName) {
        const { data: nameMatches } = await supabase
          .from('members')
          .select('*')
          .ilike('name', `%${memberName}%`)
          .limit(1);
        if (nameMatches && nameMatches.length > 0) {
          matchedMember = nameMatches[0];
        }
      }

      // 2. Fetch events and distinct assignment-based event IDs
      const [eventsData, allDuesIdsData] = await Promise.all([
        fetchAllRows(supabase, 'events', { column: 'event_date', ascending: false }),
        supabase.from('event_dues').select('event_id'),
      ]);

      const allDuesEventIds = Array.from(
        new Set<number>(
          ((allDuesIdsData.data || []) as Array<{ event_id: number }>).map((d) => d.event_id)
        )
      );

      if (!matchedMember) {
        return NextResponse.json({
          member: null,
          events: eventsData,
          allDuesEventIds,
          transactions: [],
          eventDues: [],
        });
      }

      // 3. Fetch this member's transactions and event_dues
      const [{ data: txData, error: txErr }, { data: duesData, error: duesErr }] =
        await Promise.all([
          supabase
            .from('transactions')
            .select('*')
            .eq('member_id', matchedMember.id)
            .order('created_at', { ascending: false }),
          supabase.from('event_dues').select('*').eq('member_id', matchedMember.id),
        ]);

      if (txErr) {
        throw new Error(`Failed to fetch transaction logs: ${txErr.message}`);
      }
      if (duesErr) {
        throw new Error(`Failed to fetch event dues: ${duesErr.message}`);
      }

      return NextResponse.json({
        member: matchedMember,
        events: eventsData,
        allDuesEventIds,
        transactions: txData || [],
        eventDues: duesData || [],
      });
    }

    // Default: mode === 'all' (used by /admin/dues)
    const [members, events, eventDues, transactions] = await Promise.all([
      fetchAllRows(supabase, 'members', { column: 'name', ascending: true }),
      fetchAllRows(supabase, 'events', { column: 'event_date', ascending: false }),
      fetchAllRows(supabase, 'event_dues'),
      fetchAllRows(supabase, 'transactions', { column: 'created_at', ascending: false }),
    ]);

    return NextResponse.json({
      members,
      events,
      eventDues,
      transactions,
    });
  } catch (err: any) {
    console.error('[api/ledger] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to load kpns1935 ledger data.' },
      { status: 500 }
    );
  }
}
