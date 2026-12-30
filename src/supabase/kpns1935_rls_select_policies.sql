-- ============================================================================
-- KPNS1935's Project (mumigktobshxonccrsxm.supabase.co)
-- Row Level Security (RLS) Read-Only Policies for KPNS Web Portal
--
-- HOW TO RUN:
--   1. Open Supabase Dashboard -> select "kpns1935's Project"
--   2. Go to SQL Editor -> New Query
--   3. Paste this entire file and click "Run"
--
-- WHAT THIS DOES:
--   - Keeps RLS ENABLED on all 4 ledger tables
--   - Grants SELECT (read-only) access to anon & authenticated roles so the
--     website (/member/transactions and /admin/dues) can read ledger data
--   - Keeps INSERT / UPDATE / DELETE blocked for public/anon users
-- ============================================================================

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_dues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- members
DROP POLICY IF EXISTS "Allow read access to members" ON public.members;
CREATE POLICY "Allow read access to members"
  ON public.members
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- events
DROP POLICY IF EXISTS "Allow read access to events" ON public.events;
CREATE POLICY "Allow read access to events"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- event_dues
DROP POLICY IF EXISTS "Allow read access to event_dues" ON public.event_dues;
CREATE POLICY "Allow read access to event_dues"
  ON public.event_dues
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- transactions
DROP POLICY IF EXISTS "Allow read access to transactions" ON public.transactions;
CREATE POLICY "Allow read access to transactions"
  ON public.transactions
  FOR SELECT
  TO anon, authenticated
  USING (true);
