import type {
  CampaignMetrics,
  CheckinRow,
  DailyMarketingRow,
  FunnelSnapshot,
  InteractionRow,
  PersonRow,
  RegistrationHistoryRow,
  RegistrationRow,
  StoreData,
  TargetPlan,
} from './types';

const DEFAULT_AS_OF = '2025-04-20';

function toEndOfDayMs(dateStr: string): number {
  // Date strings are YYYY-MM-DD in Asia/Kolkata (+05:30)
  return new Date(`${dateStr}T23:59:59+05:30`).getTime();
}

function toTimestampMs(isoOrDate: string): number {
  if (!isoOrDate) return 0;
  if (isoOrDate.length === 10) {
    return new Date(`${isoOrDate}T00:00:00+05:30`).getTime();
  }
  return new Date(isoOrDate).getTime();
}

function toIstDateKey(isoOrDate: string): string {
  return isoOrDate.slice(0, 10);
}

function dedupeBy<T>(rows: T[], keyFn: (row: T) => string): { unique: T[]; removed: number } {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const row of rows) {
    const key = keyFn(row);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(row);
    }
  }
  return { unique, removed: rows.length - unique.length };
}

export function computeFunnelSnapshot(store: StoreData, asOfDate: string = DEFAULT_AS_OF): FunnelSnapshot {
  const cutoffMs = toEndOfDayMs(asOfDate);

  // 1. Resolve active target version as of cutoffDate (point-in-time snapshot)
  const eligibleTargets = store.targets
    .filter((t) => toTimestampMs(t.effective_at) <= cutoffMs)
    .sort((a, b) => toTimestampMs(a.effective_at) - toTimestampMs(b.effective_at));
  const activeTarget: TargetPlan =
    eligibleTargets[eligibleTargets.length - 1] ?? store.targets[0];

  // 2. Deduplicate source tables before point-in-time filtering
  const dmDedup = dedupeBy<DailyMarketingRow>(store.daily_marketing, (r) => r.activity_id);
  const pplDedup = dedupeBy<PersonRow>(store.people, (r) => r.person_id);
  const ieDedup = dedupeBy<InteractionRow>(store.interactions, (r) => r.interaction_id);
  const regDedup = dedupeBy<RegistrationRow>(store.registrations, (r) => r.registration_id);
  const rhDedup = dedupeBy<RegistrationHistoryRow>(store.registration_history, (r) => r.history_id);
  const chkDedup = dedupeBy<CheckinRow>(store.checkins, (r) => r.event_id);

  // 3. Point-in-time filtering
  const dmFiltered = dmDedup.unique.filter((r) => toTimestampMs(r.activity_date) <= cutoffMs);
  const pplFiltered = pplDedup.unique.filter((r) => toTimestampMs(r.first_seen_at) <= cutoffMs);
  const ieFiltered = ieDedup.unique.filter((r) => toTimestampMs(r.occurred_at) <= cutoffMs);
  const regFiltered = regDedup.unique.filter((r) => toTimestampMs(r.registered_at) <= cutoffMs);
  const rhFiltered = rhDedup.unique.filter((r) => toTimestampMs(r.effective_at) <= cutoffMs);
  const chkFiltered = chkDedup.unique.filter((r) => toTimestampMs(r.occurred_at) <= cutoffMs);

  // 4. Person type map (exclude internal/staff/test from external funnel)
  const personMap = new Map<string, PersonRow>();
  for (const p of pplFiltered) {
    personMap.set(p.person_id, p);
  }
  const externalPeople = pplFiltered.filter((p) => p.person_type === 'external');
  const externalPersonIds = new Set(externalPeople.map((p) => p.person_id));

  // 5. Latest eligible registration status as of cutoffDate
  const latestStatusByReg = new Map<string, RegistrationHistoryRow>();
  const sortedRh = [...rhFiltered].sort(
    (a, b) => toTimestampMs(a.effective_at) - toTimestampMs(b.effective_at)
  );
  for (const row of sortedRh) {
    latestStatusByReg.set(row.registration_id, row);
  }

  const externalRegs = regFiltered.filter((r) => externalPersonIds.has(r.person_id));
  const nonExternalRegsCount = regFiltered.length - externalRegs.length;

  const regStatusCounts = { confirmed: 0, cancelled: 0, waitlisted: 0, interested: 0 };
  const extRegCampaignMap = new Map<string, { total: number; confirmed: number; cancelled: number; waitlisted: number; interested: number }>();

  for (const reg of externalRegs) {
    const latest = latestStatusByReg.get(reg.registration_id);
    const status = (latest?.status ?? 'interested') as keyof typeof regStatusCounts;
    if (status in regStatusCounts) {
      regStatusCounts[status] += 1;
    }
    const bucket = extRegCampaignMap.get(reg.campaign_id) ?? {
      total: 0,
      confirmed: 0,
      cancelled: 0,
      waitlisted: 0,
      interested: 0,
    };
    bucket.total += 1;
    if (status in bucket) {
      bucket[status] += 1;
    }
    extRegCampaignMap.set(reg.campaign_id, bucket);
  }

  // 6. Valid check-ins: external + admitted + verified
  const validCheckins = chkFiltered.filter(
    (c) =>
      externalPersonIds.has(c.person_id) &&
      c.result === 'admitted' &&
      c.verification === 'verified'
  );
  const invalidCheckinsCount = chkFiltered.length - validCheckins.length;

  const uniqueVisitorIds = new Set<string>();
  const day1Visitors = new Set<string>();
  const day2Visitors = new Set<string>();
  const registeredVisitorIds = new Set<string>();
  const walkinVisitorIds = new Set<string>();
  const extRegPersonIds = new Set(externalRegs.map((r) => r.person_id));

  const visitorsByCampaign = new Map<string, Set<string>>();
  const checkinsCountByCampaign = new Map<string, number>();

  for (const c of validCheckins) {
    uniqueVisitorIds.add(c.person_id);
    const dayKey = toIstDateKey(c.occurred_at);
    if (dayKey === '2025-04-12') day1Visitors.add(c.person_id);
    if (dayKey === '2025-04-13') day2Visitors.add(c.person_id);

    if (extRegPersonIds.has(c.person_id)) {
      registeredVisitorIds.add(c.person_id);
    } else {
      walkinVisitorIds.add(c.person_id);
    }

    const campId = c.campaign_id ?? personMap.get(c.person_id)?.first_campaign_id ?? null;
    if (campId) {
      const set = visitorsByCampaign.get(campId) ?? new Set<string>();
      set.add(c.person_id);
      visitorsByCampaign.set(campId, set);
      checkinsCountByCampaign.set(campId, (checkinsCountByCampaign.get(campId) ?? 0) + 1);
    }
  }

  // 7. Campaign-level aggregation
  const controlMap = new Map(store.campaign_controls.map((c) => [c.campaign_id, c]));

  const campaigns: CampaignMetrics[] = store.campaigns.map((camp) => {
    const control = controlMap.get(camp.campaign_id) ?? {
      campaign_id: camp.campaign_id,
      allocated_budget_inr: 0,
      status: 'active' as const,
      strategy_bet: 'Custom campaign',
    };

    const dmRows = dmFiltered.filter((d) => d.campaign_id === camp.campaign_id);
    const spend = dmRows.reduce((acc, r) => acc + (Number(r.marketing_spend_inr) || 0), 0);
    const impressions = dmRows.reduce((acc, r) => acc + (Number(r.impressions) || 0), 0);
    const clicks = dmRows.reduce((acc, r) => acc + (Number(r.clicks) || 0), 0);
    const reach = dmRows.reduce((acc, r) => acc + (Number(r.reported_reach) || 0), 0);
    const sessions = dmRows.reduce((acc, r) => acc + (Number(r.landing_page_sessions) || 0), 0);
    const regStartsDm = dmRows.reduce((acc, r) => acc + (Number(r.registration_starts) || 0), 0);

    const identifiedCount = externalPeople.filter(
      (p) => p.first_campaign_id === camp.campaign_id
    ).length;

    const regStats = extRegCampaignMap.get(camp.campaign_id) ?? {
      total: 0,
      confirmed: 0,
      cancelled: 0,
      waitlisted: 0,
      interested: 0,
    };

    const campVisitors = visitorsByCampaign.get(camp.campaign_id)?.size ?? 0;
    const campValidCheckins = checkinsCountByCampaign.get(camp.campaign_id) ?? 0;

    const campInteractions = ieFiltered.filter(
      (i) => i.campaign_id === camp.campaign_id && externalPersonIds.has(i.person_id)
    );
    const optOuts = campInteractions.filter((i) => i.event_type === 'opted_out').length;
    const brochureDownloads = campInteractions.filter((i) => i.event_type === 'brochure_download').length;
    const questionsSubmitted = campInteractions.filter(
      (i) => i.event_type === 'event_question_submitted'
    ).length;

    const costPerReg = regStats.total > 0 ? Number((spend / regStats.total).toFixed(1)) : null;
    const costPerVisitor = campVisitors > 0 ? Number((spend / campVisitors).toFixed(1)) : null;
    const regToVisitorPct =
      regStats.total > 0 ? Number(((campVisitors / regStats.total) * 100).toFixed(1)) : 0;
    const confToVisitorPct =
      regStats.confirmed > 0 ? Number(((campVisitors / regStats.confirmed) * 100).toFixed(1)) : 0;
    const noShowCount = Math.max(0, regStats.confirmed - campVisitors);
    const noShowPct =
      regStats.confirmed > 0 ? Number(((noShowCount / regStats.confirmed) * 100).toFixed(1)) : 0;
    const optOutPct =
      identifiedCount > 0 ? Number(((optOuts / identifiedCount) * 100).toFixed(1)) : 0;

    // Automated Scale / Watch / Cap-Restructure / Stop threshold engine (aligned to Slide 3)
    const reasons: string[] = [];
    let verdict: CampaignMetrics['verdict'] = 'WATCH';

    if (control.status === 'paused') {
      verdict = 'STOP';
      reasons.push('Campaign manually paused in Execution Manager.');
    } else if (costPerVisitor !== null && costPerVisitor > 250 && regToVisitorPct < 60) {
      verdict = 'CAP / RESTRUCTURE';
      reasons.push(`Cost/visitor ₹${costPerVisitor} exceeds ₹250 stop-loss threshold.`);
      reasons.push(`Reg-to-visitor conversion ${regToVisitorPct}% is below 60% floor.`);
      if (optOutPct > 8) {
        reasons.push(`Elevated opt-out rate (${optOutPct}% vs <8% healthy ceiling).`);
      }
    } else if (costPerVisitor !== null && costPerVisitor <= 115 && regToVisitorPct >= 75) {
      verdict = 'SCALE';
      reasons.push(`Efficient unit cost at ₹${costPerVisitor}/visitor (<= ₹115 target).`);
      reasons.push(`Strong show-up rate (${regToVisitorPct}% reg-to-visitor, >= 75%).`);
    } else {
      verdict = 'WATCH';
      if (campVisitors === 0 && spend === 0) {
        reasons.push('New or zero-activity campaign awaiting initial data.');
      } else {
        reasons.push(`Moderate efficiency (₹${costPerVisitor ?? 'N/A'}/visitor, ${regToVisitorPct}% reg-to-visitor).`);
      }
    }

    // Dynamic projection if remaining/reallocated budget is deployed at adjusted efficiency
    let projectedVisitorsAtBudget = campVisitors;
    if (control.status !== 'paused') {
      const budgetDelta = control.allocated_budget_inr - spend;
      if (budgetDelta > 0 && costPerVisitor && costPerVisitor > 0) {
        // Apply realistic diminishing/efficiency multiplier for extra spend
        const marginalMultiplier = verdict === 'SCALE' ? 1.0 : 0.75;
        projectedVisitorsAtBudget = Math.round(
          campVisitors + (budgetDelta / costPerVisitor) * marginalMultiplier
        );
      } else if (budgetDelta > 0 && campVisitors === 0) {
        // Newly added campaign without historical check-ins uses blended benchmark ₹110/visitor
        projectedVisitorsAtBudget = Math.round(control.allocated_budget_inr / 110);
      }
    }

    return {
      campaign_id: camp.campaign_id,
      campaign_name: camp.campaign_name,
      channel: camp.channel,
      owner_name: camp.owner_name,
      target_audience: camp.target_audience,
      objective: camp.objective,
      allocated_budget_inr: control.allocated_budget_inr,
      control_status: control.status,
      strategy_bet: control.strategy_bet,
      spend_inr: spend,
      budget_utilization_pct:
        control.allocated_budget_inr > 0
          ? Number(((spend / control.allocated_budget_inr) * 100).toFixed(1))
          : 0,
      impressions,
      clicks,
      ctr_pct: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
      reported_reach: reach,
      landing_page_sessions: sessions,
      registration_starts_dm: regStartsDm,
      identified_external_people: identifiedCount,
      external_registrations: regStats.total,
      confirmed_registrations: regStats.confirmed,
      cancelled_registrations: regStats.cancelled,
      waitlisted_registrations: regStats.waitlisted,
      interested_registrations: regStats.interested,
      unique_external_visitors: campVisitors,
      total_valid_checkins: campValidCheckins,
      cost_per_registration_inr: costPerReg,
      cost_per_visitor_inr: costPerVisitor,
      identified_to_reg_pct:
        identifiedCount > 0 ? Number(((regStats.total / identifiedCount) * 100).toFixed(1)) : 0,
      reg_to_visitor_pct: regToVisitorPct,
      confirmed_to_visitor_pct: confToVisitorPct,
      no_show_count: noShowCount,
      no_show_pct: noShowPct,
      opt_outs: optOuts,
      opt_out_pct: optOutPct,
      brochure_downloads: brochureDownloads,
      questions_submitted: questionsSubmitted,
      verdict,
      verdict_reasons: reasons,
      projected_visitors_at_budget: projectedVisitorsAtBudget,
    };
  });

  const totalSpend = campaigns.reduce((a, c) => a + c.spend_inr, 0);
  const totalAllocated = campaigns.reduce((a, c) => a + c.allocated_budget_inr, 0);
  const totalImpressions = campaigns.reduce((a, c) => a + c.impressions, 0);
  const totalClicks = campaigns.reduce((a, c) => a + c.clicks, 0);
  const totalSessions = campaigns.reduce((a, c) => a + c.landing_page_sessions, 0);

  const uniqueExternalVisitors = uniqueVisitorIds.size;
  const registeredVisitors = registeredVisitorIds.size;
  const walkinVisitors = walkinVisitorIds.size;
  const confirmedNoShows = Math.max(0, regStatusCounts.confirmed - registeredVisitors);

  // Task completion boost (open recovery tasks like waitlist release & reminders can contribute projected recovery)
  const doneTasks = store.tasks.filter((t) => t.status === 'done').length;
  const baseProjectedFromCampaigns =
    campaigns.reduce((a, c) => a + c.projected_visitors_at_budget, 0) + walkinVisitors;
  const projectedTotalVisitors = Math.max(uniqueExternalVisitors, baseProjectedFromCampaigns + doneTasks * 15);

  // 8. Daily time-series across covered dates
  const dailyMap = new Map<
    string,
    { date: string; spend_inr: number; sessions: number; registrations: number; checkins: number }
  >();
  const ensureDay = (d: string) => {
    let entry = dailyMap.get(d);
    if (!entry) {
      entry = { date: d, spend_inr: 0, sessions: 0, registrations: 0, checkins: 0 };
      dailyMap.set(d, entry);
    }
    return entry;
  };
  for (const r of dmFiltered) {
    const e = ensureDay(toIstDateKey(r.activity_date));
    e.spend_inr += Number(r.marketing_spend_inr) || 0;
    e.sessions += Number(r.landing_page_sessions) || 0;
  }
  for (const r of externalRegs) {
    const e = ensureDay(toIstDateKey(r.registered_at));
    e.registrations += 1;
  }
  for (const c of validCheckins) {
    const e = ensureDay(toIstDateKey(c.occurred_at));
    e.checkins += 1;
  }
  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    as_of_date: asOfDate,
    active_target: activeTarget,
    all_targets: store.targets,
    hygiene_audit: {
      duplicate_daily_marketing_removed: dmDedup.removed,
      duplicate_reg_history_removed: rhDedup.removed,
      duplicate_checkins_removed: chkDedup.removed,
      non_external_people_excluded: pplFiltered.length - externalPeople.length,
      non_external_registrations_excluded: nonExternalRegsCount,
      invalid_checkins_excluded: invalidCheckinsCount,
    },
    totals: {
      total_allocated_budget_inr: totalAllocated,
      total_spend_inr: totalSpend,
      remaining_target_budget_inr: activeTarget.marketing_budget_inr - totalSpend,
      impressions: totalImpressions,
      clicks: totalClicks,
      ctr_pct:
        totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0,
      landing_page_sessions: totalSessions,
      identified_external_people: externalPeople.length,
      external_registrations: externalRegs.length,
      confirmed_registrations: regStatusCounts.confirmed,
      cancelled_registrations: regStatusCounts.cancelled,
      waitlisted_registrations: regStatusCounts.waitlisted,
      interested_registrations: regStatusCounts.interested,
      unique_external_visitors: uniqueExternalVisitors,
      registered_visitors: registeredVisitors,
      walkin_visitors: walkinVisitors,
      total_valid_checkins: validCheckins.length,
      day1_unique_visitors: day1Visitors.size,
      day2_unique_visitors: day2Visitors.size,
      confirmed_no_shows: confirmedNoShows,
      no_show_rate_pct:
        regStatusCounts.confirmed > 0
          ? Number(((confirmedNoShows / regStatusCounts.confirmed) * 100).toFixed(1))
          : 0,
      blended_cost_per_visitor_inr:
        uniqueExternalVisitors > 0
          ? Number((totalSpend / uniqueExternalVisitors).toFixed(1))
          : null,
      blended_cost_per_reg_inr:
        externalRegs.length > 0 ? Number((totalSpend / externalRegs.length).toFixed(1)) : null,
      projected_total_visitors: projectedTotalVisitors,
      visitor_gap_to_goal: uniqueExternalVisitors - activeTarget.unique_external_visitors_goal,
      reg_gap_to_goal: externalRegs.length - activeTarget.registration_goal,
    },
    campaigns,
    daily_series: dailySeries,
    unavailable_fields_note: [
      'Venue physical capacity limit (not present in Attendee Dataset.xlsx)',
      'Ticket pricing / attendee revenue / sponsorships (Attendee dataset tracks marketing spend INR only)',
      'College/university names, student year/branch, age, or gender demographics',
      'Post-event NPS or session-level ratings',
      'Causal incrementality proof for anonymous Daily Marketing impressions/reach',
    ],
  };
}

