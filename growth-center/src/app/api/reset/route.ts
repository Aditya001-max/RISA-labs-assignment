import { NextRequest, NextResponse } from 'next/server';
import { computeFunnelSnapshot } from '@/lib/analytics';
import { resetStoreAsync } from '@/lib/store';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const store = await resetStoreAsync();
  const snapshot = computeFunnelSnapshot(store, body.asOfDate || '2025-04-20');
  return NextResponse.json({ ok: true, snapshot, tasks: store.tasks });
}
