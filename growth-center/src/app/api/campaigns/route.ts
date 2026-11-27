import { NextRequest, NextResponse } from 'next/server';
import { computeFunnelSnapshot } from '@/lib/analytics';
import { getStoreAsync, saveStoreAsync } from '@/lib/store';

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const store = await getStoreAsync();

  const campaignId = String(body.campaign_id ?? '');
  const idx = store.campaign_controls.findIndex((c) => c.campaign_id === campaignId);
  if (idx === -1) {
    return NextResponse.json({ error: `Campaign ${campaignId} not found.` }, { status: 404 });
  }

  const current = store.campaign_controls[idx];
  store.campaign_controls[idx] = {
    ...current,
    allocated_budget_inr:
      body.allocated_budget_inr !== undefined
        ? Math.max(0, Number(body.allocated_budget_inr))
        : current.allocated_budget_inr,
    status: body.status ?? current.status,
    strategy_bet: body.strategy_bet !== undefined ? String(body.strategy_bet) : current.strategy_bet,
  };

  if (body.add_spend_inr !== undefined && Number(body.add_spend_inr) !== 0) {
    const camp = store.campaigns.find((c) => c.campaign_id === campaignId);
    const delta = Number(body.add_spend_inr);
    store.daily_marketing.push({
      activity_id: `AD-MANUAL-${Date.now()}`,
      campaign_id: campaignId,
      campaign_name: camp?.campaign_name ?? campaignId,
      owner_id: camp?.owner_id ?? 'T03',
      owner_name: camp?.owner_name ?? 'Meera Iyer',
      activity_date: body.activity_date || '2025-04-11T00:00:00+05:30',
      impressions: Number(body.add_impressions ?? 0),
      clicks: Number(body.add_clicks ?? 0),
      reported_reach: 0,
      landing_page_sessions: 0,
      registration_starts: 0,
      marketing_spend_inr: delta,
      platform: 'manual_adjustment',
    });
  }

  await saveStoreAsync(store);
  const snapshot = computeFunnelSnapshot(store, body.asOfDate || '2025-04-20');
  return NextResponse.json({ ok: true, snapshot, tasks: store.tasks });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const store = await getStoreAsync();

  const nextNum = store.campaigns.length + 1;
  const campaignId = `C${String(nextNum).padStart(2, '0')}`;
  const nowIso = '2025-03-18T09:00:00+05:30';

  store.campaigns.push({
    campaign_id: campaignId,
    campaign_name: String(body.campaign_name || `New Experiment ${campaignId}`),
    channel: String(body.channel || 'whatsapp_nudge'),
    target_audience: String(body.target_audience || 'Confirmed & waitlisted external registrants'),
    objective: String(body.objective || 'Boost Day 1 & Day 2 verified check-in conversion'),
    owner_name: String(body.owner_name || 'Meera Iyer'),
    owner_id: 'T03',
    created_at: nowIso,
    planned_start_at: nowIso,
    planned_end_at: '2025-04-13T20:00:00+05:30',
  });

  store.campaign_controls.push({
    campaign_id: campaignId,
    allocated_budget_inr: Math.max(0, Number(body.allocated_budget_inr ?? 15000)),
    status: 'active',
    strategy_bet: String(body.strategy_bet || 'New growth experiment'),
  });

  await saveStoreAsync(store);
  const snapshot = computeFunnelSnapshot(store, body.asOfDate || '2025-04-20');
  return NextResponse.json({ ok: true, campaign_id: campaignId, snapshot });
}
