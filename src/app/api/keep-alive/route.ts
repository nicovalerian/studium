import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Supabase pauses free projects after about a week with no activity. A Vercel cron job
// (see vercel.json) calls this route once a day, and the small query below counts as activity.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );

  // A head-only count reads no rows, but it still runs a query on the database.
  const { error } = await supabase.from('classes').select('id', { count: 'exact', head: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
  }

  return NextResponse.json({ ok: true, checkedAt: new Date().toISOString() });
}
