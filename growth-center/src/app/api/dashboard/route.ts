import { NextRequest, NextResponse } from 'next/server';
import { computeFunnelSnapshot } from '@/lib/analytics';
import { getPersistenceMode, getStoreAsync } from '@/lib/store';

export async function GET(req: NextRequest) {
  const asOfDate = req.nextUrl.searchParams.get('asOfDate') || '2025-04-20';
  const store = await getStoreAsync();
  const snapshot = computeFunnelSnapshot(store, asOfDate);

  return NextResponse.json({
    meta: store.meta,
    event: store.event[0] ?? null,
    persistence_mode: getPersistenceMode(),
    snapshot,
    tasks: store.tasks,
  });
}
