import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { currentUser } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { apiResult } from '@/lib/server/http';
import { readRankedVisual } from '@/lib/server/ranked-visual';

const roundString = z.string().regex(/^[0-4]$/);
export async function GET(request: NextRequest) {
  const run = z.uuid().safeParse(request.nextUrl.searchParams.get('run'));
  const round = roundString.safeParse(request.nextUrl.searchParams.get('round'));
  if (!run.success || !round.success) return apiResult({ error: 'missing' }, 404);
  const sql = db();
  if (!sql) return apiResult({ error: 'unavailable' }, 503);
  try {
    const user = await currentUser();
    if (!user) return apiResult({ error: 'signin' }, 401);
    const [item] = await sql`select (questions -> current_round) ->> 'visual' as visual from public.quiz_ranked_runs
       where id = ${run.data}::uuid and user_id = ${user.id}::uuid
         and current_round = ${Number(round.data)} and game_id in ('flag-master','country-shape')
         and utc_day = (clock_timestamp() at time zone 'UTC')::date and completed_at is null
         and clock_timestamp() - started_at <= interval '14 minutes'`;
    const svg = await readRankedVisual(item?.visual,request.nextUrl);
    if (!svg) return apiResult({ error: 'missing' },404);
    return new Response(svg, { headers:{
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    } });
  } catch {
    return apiResult({ error: 'unavailable' },503);
  }
}
